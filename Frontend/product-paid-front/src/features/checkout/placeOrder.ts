import type { AppDispatch, RootState } from '../../app/store.ts'
import { createOrder } from './api/createOrder.ts'
import { orderCreated } from './checkoutSlice.ts'

/** Creates the order of the current checkout, unless it already has one. */
export function placeOrder() {
  return async (dispatch: AppDispatch, getState: () => RootState): Promise<void> => {
    const { productId, quantity, customer, delivery, order } = getState().checkout
    if (order || !productId || !customer || !delivery) return

    const created = await createOrder({ productId, quantity, customer, delivery })

    // The checkout may have been closed or restarted in the meantime.
    if (getState().checkout.delivery === delivery) dispatch(orderCreated(created))
  }
}
