// @ts-check

/**
 * Realistic, varied test data shared by all specs. Uniqueness (emails, usernames, phone)
 * comes from a timestamp where the data is built (e.g. SyncloApi.createEmployee), so names
 * may repeat between runs.
 */

const FIRST_NAMES = [
  'Ali',
  'Ayesha',
  'Hassan',
  'Fatima',
  'Usama',
  'Mahnoor',
  'Saad',
  'Iqra',
  'Zain',
  'Sana',
  'Omar',
  'Hira',
  'Faisal',
  'Maryam',
  'Kamran',
  'Nida',
  'Bilal',
  'Areeba',
  'Taha',
  'Zoya',
  'Haris',
  'Laiba',
  'Fahad',
  'Anum',
];
const LAST_NAMES = [
  'Javed',
  'Rehman',
  'Aslam',
  'Nawaz',
  'Shah',
  'Akhtar',
  'Raza',
  'Khalid',
  'Malik',
  'Qureshi',
  'Siddiqui',
  'Chaudhry',
  'Butt',
  'Ansari',
  'Mirza',
  'Hashmi',
  'Farooq',
  'Iqbal',
  'Sultan',
  'Haider',
  'Latif',
  'Saeed',
  'Abbasi',
  'Rana',
];

/**
 * @template T
 * @param {T[]} list
 * @returns {T}
 */
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** A random first/last name pair, e.g. { firstName: 'Sana', lastName: 'Mirza' }. */
export function randomPerson() {
  return { firstName: pick(FIRST_NAMES), lastName: pick(LAST_NAMES) };
}

/** A password that meets Synclo's rules, unique per run, e.g. Emp@482913x. Log it so the account can be reused. */
export function employeePassword() {
  return `Emp@${Date.now().toString().slice(-6)}x`;
}
