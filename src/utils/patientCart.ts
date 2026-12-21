export interface PatientCartItem {
  productId: string;
  name: string;
  plan: 'monthly' | 'quarterly';
  quantity: number;
  unitPrice: number;
}

const KEY = 'becoming_patient_cart';

export function readPatientCart(): PatientCartItem[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writePatientCart(items: PatientCartItem[]) {
  sessionStorage.setItem(KEY, JSON.stringify(items));
}

export function addPatientCartItem(item: PatientCartItem) {
  const items = readPatientCart();
  const existing = items.find((row) => row.productId === item.productId && row.plan === item.plan);
  if (existing) existing.quantity += item.quantity;
  else items.push(item);
  writePatientCart(items);
  return items;
}

export function clearPatientCart() {
  sessionStorage.removeItem(KEY);
}

export function patientCartTotal(items: PatientCartItem[]) {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}
