/**
 * Major beers sold in the UK, at the strength on the UK label or pump clip.
 *
 * Checked in December 2026 against UK supermarket listings (Tesco, Sainsbury's,
 * Morrisons, Ocado, Waitrose), brewery pages and the trade press (The Grocer,
 * Morning Advertiser). Strengths drift: since the 2023 duty reform brewers keep
 * cutting beers to 3.4%, the top of the cheaper duty band, so recheck this list
 * now and then.
 *
 * Where a beer is a different strength on tap or in cask than in a can or
 * bottle, it has one entry for each.
 */

export const UK_BEERS_CHECKED = "December 2026"

export type BeerStyle = "lager" | "stout" | "ale" | "wheat"

export const BEER_STYLES: { id: BeerStyle; name: string }[] = [
  { id: "lager", name: "Lager and pilsner" },
  { id: "stout", name: "Stout" },
  { id: "ale", name: "Ale, bitter and IPA" },
  { id: "wheat", name: "Wheat and Belgian" },
]

export interface Beer {
  id: string
  name: string
  /** How it's served, when the strength depends on it. */
  serve?: string
  abv: number
  style: BeerStyle
  /** Other names people search for. */
  aka?: string[]
}

export const UK_BEERS: Beer[] = [
  // Lager and pilsner
  { id: "amstel", name: "Amstel", abv: 3.4, style: "lager" },
  { id: "asahi-super-dry", name: "Asahi Super Dry", abv: 5, style: "lager" },
  { id: "becks", name: "Beck's", abv: 4.8, style: "lager" },
  { id: "becks-vier", name: "Beck's Vier", abv: 4, style: "lager" },
  { id: "birra-moretti", name: "Birra Moretti", abv: 4.6, style: "lager" },
  { id: "bud-light", name: "Bud Light", abv: 3.5, style: "lager" },
  { id: "budweiser", name: "Budweiser", abv: 4.5, style: "lager", aka: ["Bud"] },
  { id: "camden-hells", name: "Camden Hells", abv: 4.6, style: "lager" },
  { id: "carling-tap", name: "Carling", serve: "on tap", abv: 4, style: "lager" },
  { id: "carling-can", name: "Carling", serve: "can or bottle", abv: 3.4, style: "lager" },
  { id: "carling-black-label", name: "Carling Black Label", abv: 4.7, style: "lager" },
  { id: "carlsberg", name: "Carlsberg Danish Pilsner", abv: 3.4, style: "lager" },
  { id: "cobra", name: "Cobra", abv: 4.5, style: "lager" },
  { id: "coors", name: "Coors", abv: 3.4, style: "lager", aka: ["Coors Light"] },
  { id: "corona", name: "Corona Extra", abv: 4.5, style: "lager" },
  { id: "cruzcampo", name: "Cruzcampo", abv: 4.4, style: "lager" },
  { id: "desperados", name: "Desperados", abv: 5.9, style: "lager" },
  { id: "estrella-damm", name: "Estrella Damm", abv: 4.6, style: "lager" },
  { id: "fosters", name: "Foster's", abv: 3.4, style: "lager", aka: ["Fosters"] },
  { id: "grolsch", name: "Grolsch", abv: 3.4, style: "lager" },
  { id: "heineken", name: "Heineken", abv: 5, style: "lager" },
  { id: "kingfisher-bottle", name: "Kingfisher", serve: "bottle", abv: 4.5, style: "lager" },
  { id: "kingfisher-tap", name: "Kingfisher", serve: "on tap", abv: 4.1, style: "lager" },
  { id: "kronenbourg", name: "Kronenbourg 1664", abv: 4.6, style: "lager", aka: ["1664 Bière", "1664 Biere"] },
  { id: "madri", name: "Madrí Excepcional", abv: 4.6, style: "lager", aka: ["Madri"] },
  { id: "modelo", name: "Modelo Especial", abv: 4.5, style: "lager" },
  { id: "peroni", name: "Peroni Nastro Azzurro", abv: 5, style: "lager" },
  { id: "pilsner-urquell", name: "Pilsner Urquell", abv: 4.4, style: "lager" },
  { id: "pravha", name: "Pravha", abv: 4, style: "lager" },
  { id: "san-miguel", name: "San Miguel", abv: 5, style: "lager" },
  { id: "sol", name: "Sol", abv: 3.4, style: "lager" },
  { id: "staropramen", name: "Staropramen", abv: 5, style: "lager" },
  { id: "stella-artois", name: "Stella Artois", abv: 4.6, style: "lager", aka: ["Stella"] },
  { id: "tennents", name: "Tennent's Lager", abv: 4, style: "lager", aka: ["Tennents"] },
  { id: "tiger", name: "Tiger", abv: 4.8, style: "lager" },

  // Stout
  { id: "guinness-tap", name: "Guinness Draught", serve: "on tap", abv: 4.2, style: "stout", aka: ["Guinness"] },
  { id: "guinness-can", name: "Guinness Draught", serve: "can", abv: 4.1, style: "stout", aka: ["Guinness"] },

  // Ale, bitter and IPA
  { id: "abbot", name: "Abbot Ale", abv: 5, style: "ale", aka: ["Greene King"] },
  { id: "ghost-ship-cask", name: "Adnams Ghost Ship", serve: "cask", abv: 4.5, style: "ale" },
  { id: "ghost-ship-can", name: "Adnams Ghost Ship", serve: "can or bottle", abv: 4.1, style: "ale" },
  { id: "neck-oil", name: "Beavertown Neck Oil", abv: 4.3, style: "ale" },
  { id: "punk-ipa-can", name: "BrewDog Punk IPA", serve: "can or bottle", abv: 5.4, style: "ale" },
  { id: "punk-ipa-tap", name: "BrewDog Punk IPA", serve: "on tap", abv: 5.2, style: "ale" },
  { id: "hophead", name: "Dark Star Hophead", abv: 3.4, style: "ale" },
  { id: "doom-bar-cask", name: "Doom Bar", serve: "cask", abv: 4, style: "ale", aka: ["Sharp's"] },
  { id: "doom-bar-can", name: "Doom Bar", serve: "keg, can or bottle", abv: 4.3, style: "ale", aka: ["Sharp's"] },
  { id: "greene-king-ipa", name: "Greene King IPA", abv: 3.4, style: "ale" },
  { id: "hobgoblin-cask", name: "Hobgoblin Ruby", serve: "cask or can", abv: 4.5, style: "ale", aka: ["Wychwood"] },
  { id: "hobgoblin-bottle", name: "Hobgoblin Ruby", serve: "bottle", abv: 5, style: "ale", aka: ["Wychwood"] },
  { id: "john-smiths", name: "John Smith's Extra Smooth", abv: 3.4, style: "ale", aka: ["John Smiths"] },
  { id: "london-pride-cask", name: "London Pride", serve: "cask", abv: 4.1, style: "ale", aka: ["Fuller's"] },
  {
    id: "london-pride-bottle",
    name: "London Pride",
    serve: "bottle or can",
    abv: 4.7,
    style: "ale",
    aka: ["Fuller's"],
  },
  { id: "newcastle-brown", name: "Newcastle Brown Ale", abv: 4.7, style: "ale", aka: ["Newkie Brown"] },
  { id: "old-speckled-hen-cask", name: "Old Speckled Hen", serve: "cask", abv: 4.5, style: "ale" },
  { id: "old-speckled-hen-bottle", name: "Old Speckled Hen", serve: "bottle or can", abv: 5, style: "ale" },
  { id: "spitfire", name: "Spitfire Amber", abv: 4.2, style: "ale", aka: ["Shepherd Neame"] },
  { id: "landlord-cask", name: "Timothy Taylor's Landlord", serve: "cask", abv: 4.3, style: "ale" },
  { id: "landlord-bottle", name: "Timothy Taylor's Landlord", serve: "bottle", abv: 4.1, style: "ale" },
  { id: "wainwright", name: "Wainwright Golden", abv: 4.1, style: "ale" },

  // Wheat and Belgian
  { id: "hoegaarden", name: "Hoegaarden", abv: 4.9, style: "wheat" },
  { id: "leffe-blonde", name: "Leffe Blonde", serve: "can or bottle", abv: 6, style: "wheat" },
]

/** The name a logged drink carries, such as "Carling, on tap". */
export function beerLabel(beer: Beer): string {
  return beer.serve ? `${beer.name}, ${beer.serve}` : beer.name
}

/** Brand ids share the strength select with the generic strengths, so they carry a prefix. */
export const BRAND_PREFIX = "uk:"
