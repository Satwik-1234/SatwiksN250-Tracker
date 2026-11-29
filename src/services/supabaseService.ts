/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient, User } from '@supabase/supabase-js';
import { FuelLog, Trip, ServiceLog, AccessoryGear, ChainLubeRecord, GoogleSheetConfig } from '../types/fuel';
import { compressImageFile } from '../utils/imageCompression';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Your Supabase configuration (reads from environment variables or uses project defaults)
const defaultSupabaseUrl = 'https://guttdxdsvpdknjztflcp.supabase.co';
const defaultAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd1dHRkeGRzdnBka25qenRmbGNwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzMjIyNTUsImV4cCI6MjEwMDg5ODI1NX0.DNn2G4SeIcERvk9k_zw6t-D5WbCROJ8dhKvKvWDX71o';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || defaultSupabaseUrl;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || defaultAnonKey;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    fetch: (...args) => fetch(args[0], { ...args[1], cache: 'no-store' })
  }
});

// --------------------------------------------------------
// SUPABASE CRUD OPERATIONS FOR FUEL LOGS
// --------------------------------------------------------

/**
 * Adds a new fuel log to Supabase.
 */
export async function addFuelLogToSupabase(log: Omit<FuelLog, 'id' | 'synced'>): Promise<string> {
  // Parse brand and station name for the schema
  let brand = (log.brand || '').trim();
  let stationName = (log.stationName || '').trim();
  if (!brand && stationName) {
    if (stationName.includes(' ')) {
      const parts = stationName.split(' ');
      brand = parts[0];
      stationName = parts.slice(1).join(' ');
    } else {
      brand = stationName;
    }
  }

  // Parse date and time
  const d = new Date(log.date);
  const log_date = d.toISOString().split('T')[0];
  const log_time = d.toTimeString().split(' ')[0];

  const payload = {
    log_date,
    log_time,
    date_iso: log.date,
    date: log.date,
    brand,
    station_name: stationName,
    odometer: log.odometer,
    is_full_tank: log.isFullTank,
    qty_filled_litres: log.fuelAmount,
    fuel_amount: log.fuelAmount,
    price_per_litre: log.pricePerLitre,
    amount_paid: log.totalCost,
    total_cost: log.totalCost,
    distance_from_last: log.distanceCalculated,
    distance_calculated: log.distanceCalculated,
    mileage_kmpl: log.mileageCalculated,
    mileage_calculated: log.mileageCalculated,
    cost_per_km: log.costPerKmCalculated,
    cost_per_km_calculated: log.costPerKmCalculated,
    trip_type: log.tripType,
    notes: log.notes,
    synced_to_sheet: true,
    synced: true,
  };

  const { data, error } = await supabase
    .from('fuel_logs')
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error("Error adding document to Supabase: ", error);
    throw error;
  }

  return data.id;
}

/**
 * Fetches all fuel logs from Supabase, ordered by Date (newest first).
 */
export async function fetchFuelLogsFromSupabase(): Promise<FuelLog[]> {
  const { data, error } = await supabase
    .from('fuel_logs')
    .select('*')
    .order('date_iso', { ascending: false });

  if (error) {
    console.error("Error fetching documents from Supabase: ", error);
    return [];
  }

  // Filter out any Shetimal / roadside top-up false duplicate entries
  const cleanData = data.filter((row: any) => {
    const sName = (row.station_name || '').toLowerCase();
    const brand = (row.brand || '').toLowerCase();
    const notes = (row.notes || '').toLowerCase();
    const isShetimal = 
      sName.includes('shetimal') || 
      brand.includes('shetimal') || 
      notes.includes('shetimal') || 
      notes.includes('roadside topup') ||
      (row.qty_filled_litres === 1.78 && row.amount_paid === 199.72);
    return !isShetimal;
  });

  return cleanData.map(mapSupabaseRowToFuelLog);
}

/**
 * Delete any false Shetimal / roadside topup logs from Supabase
 */
export async function deleteShetimalLogsFromSupabase(): Promise<void> {
  try {
    await supabase.from('fuel_logs').delete().ilike('station_name', '%shetimal%');
    await supabase.from('fuel_logs').delete().ilike('brand', '%shetimal%');
    await supabase.from('fuel_logs').delete().ilike('notes', '%roadside topup%');
    await supabase.from('fuel_logs').delete().eq('qty_filled_litres', 1.78).eq('amount_paid', 199.72);
  } catch (err) {
    console.warn('Cleanup Shetimal error:', err);
  }
}

/**
 * Subscribes to real-time updates from Supabase.
 */
export function subscribeToFuelLogs(callback: (logs: FuelLog[]) => void) {
  // First fetch the initial data
  fetchFuelLogsFromSupabase().then(callback);

  // Then subscribe to changes
  const channel = supabase
    .channel('public:fuel_logs')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'fuel_logs' },
      async () => {
        // Simple strategy: refetch all on any change
        const logs = await fetchFuelLogsFromSupabase();
        callback(logs);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// --------------------------------------------------------
// MIGRATION HELPER
// --------------------------------------------------------

export async function migrateLogsToSupabase(rawLogs: FuelLog[]) {
  for (const log of rawLogs) {
    let brand = '';
    let stationName = log.stationName || '';
    if (stationName.includes(' ')) {
      const parts = stationName.split(' ');
      brand = parts[0];
      stationName = parts.slice(1).join(' ');
    } else if (stationName) {
      brand = stationName;
    }

    const d = new Date(log.date);
    const log_date = d.toISOString().split('T')[0];
    const log_time = d.toTimeString().split(' ')[0];

    const payload = {
      log_date,
      log_time,
      date_iso: log.date,
      brand,
      station_name: stationName,
      odometer: log.odometer,
      is_full_tank: log.isFullTank,
      qty_filled_litres: log.fuelAmount,
      price_per_litre: log.pricePerLitre,
      amount_paid: log.totalCost,
      distance_from_last: log.distanceCalculated,
      mileage_kmpl: log.mileageCalculated,
      cost_per_km: log.costPerKmCalculated,
      trip_type: log.tripType,
      notes: log.notes,
      synced_to_sheet: true,
      created_at: log.date // preserve original creation time conceptually
    };

    const { error } = await supabase.from('fuel_logs').insert([payload]);
    if (error) {
      console.error("Migration error for log:", log.id, error);
    }
  }
}

/**
 * Nuclear reset: delete ALL fuel_logs from Supabase and re-insert the
 * complete, correctly-calculated dataset. Use when Supabase data is
 * out of sync with Google Sheets / hardcoded data.
 */
export async function fullResetAndMigrate(correctLogs: FuelLog[]): Promise<{ success: boolean; migrated: number; error?: string }> {
  try {
    // Step 1: Delete all existing fuel_logs
    const { error: deleteError } = await supabase
      .from('fuel_logs')
      .delete()
      .gte('id', '00000000-0000-0000-0000-000000000000'); // matches all UUIDs

    if (deleteError) {
      console.error("Delete failed:", deleteError);
      return { success: false, migrated: 0, error: deleteError.message };
    }

    // Step 2: Insert all correct logs in a single batch
    const payloads = correctLogs.map((log) => {
      let brand = '';
      let stationName = log.stationName || '';
      if (stationName.includes(' ')) {
        const parts = stationName.split(' ');
        brand = parts[0];
        stationName = parts.slice(1).join(' ');
      } else if (stationName) {
        brand = stationName;
      }

      const d = new Date(log.date);
      const log_date = d.toISOString().split('T')[0];
      const log_time = d.toTimeString().split(' ')[0];

      return {
        log_date,
        log_time,
        date_iso: log.date,
        brand,
        station_name: stationName,
        odometer: log.odometer,
        is_full_tank: log.isFullTank,
        qty_filled_litres: log.fuelAmount,
        price_per_litre: log.pricePerLitre,
        amount_paid: log.totalCost,
        distance_from_last: log.distanceCalculated ?? 0,
        mileage_kmpl: log.mileageCalculated ?? null,
        cost_per_km: log.costPerKmCalculated ?? null,
        trip_type: log.tripType || 'Commute',
        notes: log.notes || '',
        synced_to_sheet: true,
      };
    });

    const { error } = await supabase.from('fuel_logs').insert(payloads);
    if (error) {
      console.error("Migration error:", error);
      return { success: false, migrated: 0, error: error.message };
    }

    return { success: true, migrated: payloads.length };
  } catch (err: any) {
    return { success: false, migrated: 0, error: err.message };
  }
}

// --------------------------------------------------------
// HELPER MAPPER
// --------------------------------------------------------

function mapSupabaseRowToFuelLog(row: any): FuelLog {
  const brand = row.brand || undefined;
  const stationName = row.station_name || undefined;

  let resolvedDate = row.date_iso || row.date;
  if (!resolvedDate && row.log_date) {
    resolvedDate = row.log_time ? `${row.log_date}T${row.log_time}` : row.log_date;
  }
  if (!resolvedDate || isNaN(new Date(resolvedDate).getTime())) {
    resolvedDate = new Date().toISOString();
  }

  return {
    id: String(row.id || `log-${Date.now()}`),
    date: resolvedDate,
    odometer: Number(row.odometer ?? 0),
    fuelAmount: Number(row.qty_filled_litres ?? row.fuel_amount ?? 0),
    totalCost: Number(row.amount_paid ?? row.total_cost ?? 0),
    pricePerLitre: Number(row.price_per_litre ?? 0),
    isFullTank: Boolean(row.is_full_tank),
    tripType: row.trip_type || 'Commute',
    brand: brand,
    stationName: stationName || [brand, 'Station'].filter(Boolean).join(' ') || 'Station',
    fuelBars: row.fuel_bars !== undefined && row.fuel_bars !== null ? Number(row.fuel_bars) : undefined,
    notes: row.notes || undefined,
    distanceCalculated: row.distance_from_last !== null && row.distance_from_last !== undefined ? Number(row.distance_from_last) : (row.distance_calculated !== null && row.distance_calculated !== undefined ? Number(row.distance_calculated) : undefined),
    mileageCalculated: row.mileage_kmpl !== null && row.mileage_kmpl !== undefined ? Number(row.mileage_kmpl) : (row.mileage_calculated !== null && row.mileage_calculated !== undefined ? Number(row.mileage_calculated) : undefined),
    costPerKmCalculated: row.cost_per_km !== null && row.cost_per_km !== undefined ? Number(row.cost_per_km) : (row.cost_per_km_calculated !== null && row.cost_per_km_calculated !== undefined ? Number(row.cost_per_km_calculated) : undefined),
    synced: Boolean(row.synced_to_sheet ?? row.synced ?? true)
  };
}

// --------------------------------------------------------
// SUPABASE AUTHENTICATION (OWNER MODE)
// --------------------------------------------------------

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.message.includes("Invalid login credentials")) {
        throw new Error('Incorrect email or password.');
    }
    throw new Error(error.message);
  }
  
  if (!data.user) throw new Error("Sign in failed");
  return data.user;
}

export async function signUpWithEmail(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
  
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error("Sign up failed");
    return data.user;
}

export async function signInWithGoogle(): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined
    }
  });
  if (error) throw new Error(error.message);
}

export async function signInWithPhone(phone: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({
    phone,
  });
  if (error) throw new Error(error.message);
}

export async function verifyPhoneOtp(phone: string, token: string): Promise<User> {
  const { data, error } = await supabase.auth.verifyOtp({
    phone,
    token,
    type: 'sms',
  });
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error("OTP Verification failed");
  return data.user;
}

export async function signOutUser(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export function subscribeToAuthChanges(callback: (user: User | null) => void) {
  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    (event, session) => {
      callback(session?.user || null);
    }
  );

  return () => {
    subscription.unsubscribe();
  };
}

// --------------------------------------------------------
// --------------------------------------------------------
// SUPABASE STORAGE (PHOTOS/DOCUMENTS)
// --------------------------------------------------------

export function convertFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export async function uploadFileToSupabase(originalFile: File, path: string): Promise<string> {
  const file = await compressImageFile(originalFile);
  // Derive name/type from the ACTUAL object being stored: compressImageFile
  // re-encodes images to WebP and renames them *.webp, so naming/marking the
  // object with the ORIGINAL extension ("photo.jpg" holding WebP bytes,
  // served as image/jpeg) breaks previews on strict browsers/PDF viewers.
  const safeExt = (name: string): string => {
    const dot = name.lastIndexOf('.');
    return dot > -1 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : 'dat';
  };
  const fileExt = safeExt(file.name || originalFile.name);
  const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
  const filePath = `${path}/${fileName}`;
  const bucketName = 'bike_documents_N250';

  let determinedContentType = file.type || originalFile.type || '';
  if (!determinedContentType) {
    const ext = fileExt.toLowerCase();
    if (ext === 'pdf') determinedContentType = 'application/pdf';
    else if (ext === 'html' || ext === 'htm') determinedContentType = 'text/html';
    else if (ext === 'png') determinedContentType = 'image/png';
    else if (ext === 'jpg' || ext === 'jpeg') determinedContentType = 'image/jpeg';
    else if (ext === 'webp') determinedContentType = 'image/webp';
    else determinedContentType = 'application/octet-stream';
  }

  try {
    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        contentType: determinedContentType,
        upsert: true,
      });

    if (!uploadError) {
      const { data } = supabase.storage.from(bucketName).getPublicUrl(filePath);
      return data.publicUrl;
    }
    console.warn('Supabase storage direct upload error, falling back to data URL:', uploadError.message);
  } catch (err: any) {
    console.warn('Supabase storage upload exception, falling back to data URL:', err.message);
  }

  return await convertFileToDataUrl(file);
}

// --------------------------------------------------------
// SERVICE LOGS CRUD
// --------------------------------------------------------

export async function addServiceLog(log: Omit<ServiceLog, 'id'>, file?: File): Promise<{ id: string; uploadWarning?: string }> {
  let documentUrl = log.documentUrl;
  let uploadWarning: string | undefined;

  if (file) {
    try {
      documentUrl = await uploadFileToSupabase(file, 'service_bills');
      if (documentUrl.startsWith('data:')) {
        uploadWarning = 'Storage upload unavailable — bill stored inline (larger record).';
      }
    } catch (uploadErr: any) {
      console.warn('File upload failed, using Data URL fallback:', uploadErr.message);
      documentUrl = await convertFileToDataUrl(file);
      uploadWarning = 'Storage upload failed — bill stored inline as data URL.';
    }
  }

  const payload = {
    date: log.date,
    odometer: log.odometer,
    service_type: log.serviceType,
    service_center: log.serviceCenter,
    total_cost: log.totalCost,
    notes: log.notes,
    document_url: documentUrl,
  };

  const { data, error } = await supabase.from('service_logs').insert([payload]).select().single();
  if (error) throw error;
  return { id: data.id, uploadWarning };
}

/** strict: throw on a failed read instead of returning [] (sync must not mistake an error for "no rows"). */
export async function fetchServiceLogs(opts: { strict?: boolean } = {}): Promise<ServiceLog[]> {
  const { data, error } = await supabase.from('service_logs').select('*').order('date', { ascending: false });
  if (error) {
    if (opts.strict) throw error;
    return [];
  }
  return data.map(row => ({
    id: row.id,
    date: row.date,
    odometer: Number(row.odometer) || 0,
    serviceType: row.service_type,
    serviceCenter: row.service_center,
    totalCost: Number(row.total_cost) || 0,
    notes: row.notes,
    documentUrl: row.document_url,
  }));
}

export function subscribeToServiceLogs(callback: (logs: ServiceLog[]) => void) {
  fetchServiceLogs().then(callback);
  const channel = supabase
    .channel('public:service_logs')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'service_logs' },
      async () => {
        const logs = await fetchServiceLogs();
        callback(logs);
      }
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export async function updateServiceLog(id: string, log: Omit<ServiceLog, 'id'>, file?: File): Promise<{ uploadWarning?: string }> {
  if (!UUID_REGEX.test(id)) {
    const res = await addServiceLog(log, file);
    return { uploadWarning: res.uploadWarning };
  }

  let documentUrl = log.documentUrl;
  let uploadWarning: string | undefined;

  if (file) {
    try {
      documentUrl = await uploadFileToSupabase(file, 'service_bills');
      if (documentUrl.startsWith('data:')) {
        uploadWarning = 'Storage upload unavailable — bill stored inline (larger record).';
      }
    } catch (uploadErr: any) {
      console.warn('File upload failed, using Data URL fallback:', uploadErr.message);
      documentUrl = await convertFileToDataUrl(file);
      uploadWarning = 'Storage upload failed — bill stored inline as data URL.';
    }
  }

  const payload: any = {
    date: log.date,
    odometer: log.odometer,
    service_type: log.serviceType,
    service_center: log.serviceCenter,
    total_cost: log.totalCost,
    notes: log.notes,
  };
  if (documentUrl !== undefined) {
    payload.document_url = documentUrl;
  }

  const { error } = await supabase.from('service_logs').update(payload).eq('id', id);
  if (error) throw error;
  return { uploadWarning };
}

// --------------------------------------------------------
// ACCESSORIES & GEAR CRUD
// --------------------------------------------------------

export async function addAccessory(item: Omit<AccessoryGear, 'id'>, file?: File): Promise<{ id: string; uploadWarning?: string }> {
  let photoUrl = item.photoUrl;
  let uploadWarning: string | undefined;

  if (file) {
    try {
      photoUrl = await uploadFileToSupabase(file, 'accessories');
      if (photoUrl.startsWith('data:')) {
        uploadWarning = 'Storage upload unavailable — photo stored inline (larger record).';
      }
    } catch (uploadErr: any) {
      console.warn('File upload failed, using Data URL fallback:', uploadErr.message);
      photoUrl = await convertFileToDataUrl(file);
      uploadWarning = 'Storage upload failed — photo stored inline as data URL.';
    }
  }

  const payload = {
    date_purchased: item.datePurchased,
    item_name: item.itemName,
    category: item.category,
    brand: item.brand,
    cost: item.cost,
    notes: item.notes,
    photo_url: photoUrl,
  };

  const { data, error } = await supabase.from('accessories_gear').insert([payload]).select().single();
  if (error) throw error;
  return { id: data.id, uploadWarning };
}

export async function updateAccessory(id: string, item: Omit<AccessoryGear, 'id'>, file?: File): Promise<{ uploadWarning?: string }> {
  if (!UUID_REGEX.test(id)) {
    const res = await addAccessory(item, file);
    return { uploadWarning: res.uploadWarning };
  }

  let photoUrl = item.photoUrl;
  let uploadWarning: string | undefined;

  if (file) {
    try {
      photoUrl = await uploadFileToSupabase(file, 'accessories');
      if (photoUrl.startsWith('data:')) {
        uploadWarning = 'Storage upload unavailable — photo stored inline (larger record).';
      }
    } catch (uploadErr: any) {
      console.warn('File upload failed, using Data URL fallback:', uploadErr.message);
      photoUrl = await convertFileToDataUrl(file);
      uploadWarning = 'Storage upload failed — photo stored inline as data URL.';
    }
  }

  const payload: any = {
    date_purchased: item.datePurchased,
    item_name: item.itemName,
    category: item.category,
    brand: item.brand,
    cost: item.cost,
    notes: item.notes,
  };
  if (photoUrl !== undefined) {
    payload.photo_url = photoUrl;
  }

  const { error } = await supabase.from('accessories_gear').update(payload).eq('id', id);
  if (error) throw error;
  return { uploadWarning };
}

/** strict: throw on a failed read instead of returning []. */
export async function fetchAccessories(opts: { strict?: boolean } = {}): Promise<AccessoryGear[]> {
  const { data, error } = await supabase.from('accessories_gear').select('*').order('date_purchased', { ascending: false });
  if (error) {
    if (opts.strict) throw error;
    return [];
  }
  return data.map(row => ({
    id: row.id,
    datePurchased: row.date_purchased ? String(row.date_purchased).split('T')[0] : row.date_purchased,
    itemName: row.item_name,
    category: row.category,
    brand: row.brand,
    cost: Number(row.cost) || 0,
    notes: row.notes,
    photoUrl: row.photo_url,
  }));
}

export function subscribeToAccessories(callback: (items: AccessoryGear[]) => void) {
  fetchAccessories().then(callback);
  const channel = supabase
    .channel('public:accessories_gear')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'accessories_gear' },
      async () => {
        const items = await fetchAccessories();
        callback(items);
      }
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// --------------------------------------------------------
// DELETE OPERATIONS
// --------------------------------------------------------

export async function deleteFuelLogFromSupabase(id: string): Promise<void> {
  if (!UUID_REGEX.test(id)) return;
  const { error } = await supabase.from('fuel_logs').delete().eq('id', id);
  if (error) throw error;
}

export async function deleteServiceLog(id: string): Promise<void> {
  if (!UUID_REGEX.test(id)) return;
  const { error } = await supabase.from('service_logs').delete().eq('id', id);
  if (error) throw error;
}

export async function deleteAccessory(id: string): Promise<void> {
  if (!UUID_REGEX.test(id)) return;
  const { error } = await supabase.from('accessories_gear').delete().eq('id', id);
  if (error) throw error;
}

// --------------------------------------------------------
// TRIPS SUPABASE OPERATIONS
// --------------------------------------------------------

/** strict: throw on a failed read instead of returning []. */
export async function fetchTripsFromSupabase(opts: { strict?: boolean } = {}): Promise<Trip[]> {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .order('departure_date', { ascending: false });

  if (error && opts.strict) throw error;
  if (error || !data || data.length === 0) return [];

  return data.map((row: any) => ({
    id: row.id,
    name: row.name,
    tripType: row.trip_type,
    fromLocation: row.from_location || undefined,
    toLocation: row.to_location || undefined,
    startDate: row.start_date || row.departure_date,
    endDate: row.end_date || row.arrival_date || undefined,
    departureDate: row.departure_date || undefined,
    departureTime: row.departure_time || undefined,
    arrivalDate: row.arrival_date || undefined,
    arrivalTime: row.arrival_time || undefined,
    startOdometer: Number(row.start_odometer),
    endOdometer: row.end_odometer ? Number(row.end_odometer) : undefined,
    distanceCovered: row.distance_covered ? Number(row.distance_covered) : (row.total_distance ? Number(row.total_distance) : undefined),
    totalDistance: row.total_distance ? Number(row.total_distance) : undefined,
    totalFuelCost: Number(row.total_fuel_cost || 0),
    totalFuelLitres: Number(row.total_fuel_litres || 0),
    avgMileage: row.avg_mileage ? Number(row.avg_mileage) : undefined,
    avgFuelEconomy: row.avg_fuel_economy ? Number(row.avg_fuel_economy) : undefined,
    calculatedFuelEconomy: row.calculated_fuel_economy ? Number(row.calculated_fuel_economy) : undefined,
    notes: row.notes || undefined,
  }));
}

export function subscribeToTrips(callback: (trips: Trip[]) => void) {
  fetchTripsFromSupabase().then(callback);
  const channel = supabase
    .channel('public:trips')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'trips' },
      async () => {
        const trips = await fetchTripsFromSupabase();
        callback(trips);
      }
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

export async function saveTripToSupabase(trip: Omit<Trip, 'id'>, id?: string): Promise<string> {
  // A real cloud id: a "trip-…" id here would look like a never-saved local record to sync.
  const tripId = id || crypto.randomUUID();
  const payload: any = {
    id: tripId,
    name: trip.name,
    trip_type: trip.tripType || 'Highway',
    from_location: trip.fromLocation || 'Home',
    to_location: trip.toLocation || 'Destination',
    start_date: trip.startDate || new Date().toISOString(),
    end_date: trip.endDate || null,
    departure_date: trip.departureDate || null,
    departure_time: trip.departureTime || null,
    arrival_date: trip.arrivalDate || null,
    arrival_time: trip.arrivalTime || null,
    start_odometer: trip.startOdometer,
    end_odometer: trip.endOdometer || null,
    distance_covered: trip.distanceCovered || trip.totalDistance || 0,
    total_distance: trip.distanceCovered || trip.totalDistance || 0,
    total_fuel_cost: trip.totalFuelCost || 0,
    total_fuel_litres: trip.totalFuelLitres || 0,
    avg_fuel_economy: trip.avgFuelEconomy || trip.avgMileage || null,
    avg_mileage: trip.avgMileage || trip.avgFuelEconomy || null,
    calculated_fuel_economy: trip.calculatedFuelEconomy || null,
    notes: trip.notes || '',
  };

  const { error } = await supabase
    .from('trips')
    .upsert(payload);

  if (error) throw error;
  return tripId;
}

export async function deleteTripFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from('trips').delete().eq('id', id);
  if (error) throw error;
}

// --------------------------------------------------------
// GOOGLE SHEET CONFIG SHARING (so every device syncs the Sheet)
// The webAppUrl used to live only in each device's localStorage, which made
// the phone silently skip Sheet sync even though the PC was configured.
// --------------------------------------------------------

export async function fetchSheetConfigFromSupabase(): Promise<GoogleSheetConfig | null> {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'sheet_config')
      .maybeSingle();

    if (error || !data || !data.value) return null;
    const cfg = data.value as GoogleSheetConfig;
    return cfg && typeof cfg.webAppUrl === 'string' ? cfg : null;
  } catch {
    return null;
  }
}

export async function saveSheetConfigToSupabase(config: GoogleSheetConfig): Promise<void> {
  try {
    await supabase.from('app_settings').upsert({
      key: 'sheet_config',
      value: config,
      updated_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Failed to share Sheet config via Supabase:', err);
  }
}

// --------------------------------------------------------
// CHAIN LUBE / MAINTENANCE PERSISTENCE
// --------------------------------------------------------

export async function fetchChainLubeFromSupabase(): Promise<ChainLubeRecord | null> {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'chain_lube')
      .maybeSingle();

    if (error || !data || !data.value) return null;
    return data.value as ChainLubeRecord;
  } catch {
    return null;
  }
}

export async function saveChainLubeToSupabase(record: ChainLubeRecord): Promise<void> {
  try {
    await supabase.from('app_settings').upsert({
      key: 'chain_lube',
      value: record,
      updated_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Failed to sync chain lube to Supabase:', err);
  }
}

export async function fetchCareStateFromSupabase(): Promise<Record<string, { lastDoneDate: string; lastDoneOdometer?: number }> | null> {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'care_state_v1')
      .maybeSingle();

    if (error || !data || !data.value) return null;
    return data.value as Record<string, { lastDoneDate: string; lastDoneOdometer?: number }>;
  } catch {
    return null;
  }
}

export async function saveCareStateToSupabase(state: Record<string, { lastDoneDate: string; lastDoneOdometer?: number }>): Promise<void> {
  try {
    await supabase.from('app_settings').upsert({
      key: 'care_state_v1',
      value: state,
      updated_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Failed to sync care state to Supabase:', err);
  }
}

