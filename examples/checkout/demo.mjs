import { confirmOrder, previewTotal, renderCart } from './ui/cart-screen.mjs'

const cart = [
  {
    name: 'Field notebook',
    quantity: 2,
    priceCents: 1500
  },
  {
    name: 'Pencil set',
    quantity: 1,
    priceCents: 2000
  }
]

const isMember = true

// The cart contains exactly 50.00 in merchandise.
// Compare the preview shown here with the charged total.
renderCart(cart, isMember)
const receipt = confirmOrder(cart, isMember)

if (receipt) {
  const preview = previewTotal(cart, isMember)
  const difference = preview - receipt.total
  console.log('Preview minus charge (cents):', difference)
  if (difference !== 0) {
    console.warn('The displayed total differs from the receipt.')
  }
}
