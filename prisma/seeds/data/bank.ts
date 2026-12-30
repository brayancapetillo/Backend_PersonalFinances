import { Bank } from '@domain/entities/bank.entity'

export const dataBank: Array<Pick<Bank, 'name'>> = [
  { name: 'BBVA Bancomer' },
  { name: 'Citibanamex' },
  { name: 'Santander México' },
  { name: 'HSBC México' },
  { name: 'Banorte' },
  { name: 'Scotiabank' },
  { name: 'Inbursa' },
  { name: 'Banco Azteca' },
  { name: 'Banco del Bajío (BanBajío)' },
  { name: 'Banregio' },
  { name: 'Banco Multiva' },
  { name: 'Afirme' },
  { name: 'Intercam Banco' },
  { name: 'BanCoppel' },
  { name: 'Nu' },
  { name: 'RappiCard' },
  { name: 'Efectivo' },
  // The ones that issue vouchers
  { name: 'Edenred' },
  { name: 'Sí Vale' },
  { name: 'Pluxee' },
  { name: 'Efectivale' },
  { name: 'Broxel' },
  { name: 'Toka' },
  { name: 'Otro emisor de vales' }
]
