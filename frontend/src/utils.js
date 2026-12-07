export const money = value => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(value)
export const date = value => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value))
export const normalize = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr')
export const categories = [
  { name: 'Figurines', image: '/images/figurines.svg', description: 'Des créatures à collectionner' },
  { name: 'Blu-ray', image: '/images/films.svg', description: 'Le cinéma sous toutes ses formes' },
  { name: 'Jeux', image: '/images/jeux.svg', description: 'Des aventures hors du commun' }
]
export function productImage(product) {
  return categories.find(item => item.name === product?.category)?.image || '/images/collection.svg'
}
export function filterProducts(products, { query = '', category = '', sort = 'default', inStock = false, maxPrice = '' } = {}) {
  const term = normalize(query.trim())
  const filtered = products.filter(p =>
    (!category || p.category === category) && (!inStock || p.stock > 0) &&
    (maxPrice === '' || p.price <= Number(maxPrice)) &&
    [p.name, p.category, p.description].some(value => normalize(value).includes(term)))
  if (sort === 'price-asc') filtered.sort((a, b) => a.price - b.price)
  if (sort === 'price-desc') filtered.sort((a, b) => b.price - a.price)
  if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  return filtered
}
