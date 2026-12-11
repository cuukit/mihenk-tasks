/**
 * Every event the shop sends. The data team's dashboards read these names and
 * fields; see CONTRIBUTING.md before changing one.
 */
export type AnalyticsEvent =
  | { name: 'product_viewed'; productId: string }
  | { name: 'search'; query: string; results: number }
  | { name: 'add_to_cart'; productId: string; quantity: number; source: AddSource }
  | { name: 'remove_from_cart'; productId: string }
  /**
   * `price` is in dollars, e.g. 29.99: the "saved value" dashboard was built on
   * it before amounts moved to cents, and its column stays dollars.
   */
  | { name: 'product_saved'; productId: string; price: number }
  | { name: 'checkout_started'; itemCount: number; subtotal: number }
  | { name: 'order_placed'; orderId: string; total: number }
  | { name: 'review_submitted'; productId: string; rating: number };

/** Where an add-to-cart came from. */
export type AddSource = 'list' | 'detail' | 'saved' | 'reorder';

export type AnalyticsEventName = AnalyticsEvent['name'];
