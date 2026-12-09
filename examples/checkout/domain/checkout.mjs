import { showReceipt, showWarning } from '../ui/cart-screen.mjs'
import { writeReceipt } from '../storage.mjs'

export function checkout(cart, member) {
  if (!cart.length) {
    showWarning('Add an item before checking out.')
    return null
  }

  const subtotal = cart.reduce(
    (sum, line) => sum + line.priceCents * line.quantity,
    0
  )
  const discount = member && subtotal >= 5000
    ? Math.round(subtotal * 0.1)
    : 0
  const receipt = {
    lines: cart.map(line => ({ ...line })),
    subtotal,
    discount,
    total: subtotal - discount
  }

  writeReceipt(receipt)
  showReceipt(receipt)
  return receipt
}
