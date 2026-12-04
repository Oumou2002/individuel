export function cartCount(items) {
  return items.reduce((sum, item) => sum + item.quantity, 0)
}
export function nextQuantity(items, productId) {
  return (items.find(item => item.product_id === productId)?.quantity || 0) + 1
}
