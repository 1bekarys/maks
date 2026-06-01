
import { Product } from "../types"

import { products as bystrorazyomnye_soedineniya } from "./brs"
import { products as katushki_dlya_shlangov } from "./reels"
import { products as moyki_vysokogo_davleniya } from "./pressure-washers"
import { products as moyki_datchikovdavleniya } from "./pressure-switches"
import { products as moyki_klapany } from "./valves"
import { products as moyki_manometry } from "./gauges"
import { products as moyki_reduktor } from "./gearboxes"
import { products as moyki_remkomplekty } from "./repir-kits"
import { products as nasadki_forsunki } from "./nozzles"
import { products as nasosy } from "./pumps"
import { products as perekhodniki_i_soedineniya } from "./adapters"
import { products as pistolety_dlya_moyki } from "./guns"
import { products as prochie_aksessuary } from "./accessories"
import { products as shlangi_vysokogo_davleniya } from "./hoses"

export const allProducts: Product[] = [
  ...bystrorazyomnye_soedineniya,
  ...katushki_dlya_shlangov,
  ...moyki_vysokogo_davleniya,
  ...moyki_datchikovdavleniya,
  ...moyki_klapany,
  ...moyki_manometry,
  ...moyki_reduktor,
  ...moyki_remkomplekty,
  ...nasadki_forsunki,
  ...nasosy,
  ...perekhodniki_i_soedineniya,
  ...pistolety_dlya_moyki,
  ...prochie_aksessuary,
  ...shlangi_vysokogo_davleniya,
]

export function getProductCountByCategory(categorySlug: string): number {
  return allProducts.filter((p) => p.category === categorySlug).length
}
