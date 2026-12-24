import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useApi } from '../../api/client';
import { useAnalytics } from '../../analytics/AnalyticsContext';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Field } from '../../components/Field';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useCart } from '../cart/CartContext';
import { CartSummary } from '../cart/CartSummary';
import { useRecentOrders } from '../orders/recentOrders';
import { DispatchNote } from '../shipping/DispatchNote';
import {
  COUNTRIES,
  FIELD_ORDER,
  emptyCheckout,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutValues,
} from './checkoutForm';
import './checkout.css';

export function CheckoutPage() {
  const api = useApi();
  const navigate = useNavigate();
  const { cart, totals, dispatch } = useCart();
  const [values, setValues] = useState<CheckoutValues>(emptyCheckout);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { track } = useAnalytics();
  const [, rememberOrder] = useRecentOrders();
  useDocumentTitle('Checkout');

  const hasLines = cart.lines.length > 0;
  useEffect(() => {
    if (hasLines) track({ name: 'checkout_started', itemCount: totals.itemCount, subtotal: totals.subtotal });
    // Once per visit to the page, not on every quantity change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasLines]);

  if (cart.lines.length === 0) {
    return (
      <EmptyState title="Your cart is empty">
        <p>
          <Link to="/products">Browse products</Link>
        </p>
      </EmptyState>
    );
  }

  const update = (name: keyof CheckoutValues) => (event: { target: { value: string } }) => {
    setValues((current) => ({ ...current, [name]: event.target.value }));
    // Clear a field's error as soon as the person starts fixing it.
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validateCheckout(values);
    setErrors(found);
    const firstInvalid = FIELD_ORDER.find((name) => found[name]);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const order = await api.createOrder({
        customer: values,
        lines: cart.lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
      });
      rememberOrder(order.id);
      track({ name: 'order_placed', orderId: order.id, total: order.total });
      dispatch({ type: 'clear' });
      navigate(`/orders/${order.id}`);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not place the order');
      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-page">
      <form ref={formRef} className="checkout-form" noValidate onSubmit={onSubmit} aria-labelledby="checkout-title">
        <h1 id="checkout-title">Checkout</h1>
        <Field label="Full name" error={errors.fullName}>
          {(control) => (
            <input {...control} name="fullName" autoComplete="name" value={values.fullName} onChange={update('fullName')} />
          )}
        </Field>
        <Field label="Email" error={errors.email}>
          {(control) => (
            <input
              {...control}
              name="email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={update('email')}
            />
          )}
        </Field>
        <Field label="Address" error={errors.address}>
          {(control) => (
            <input
              {...control}
              name="address"
              autoComplete="street-address"
              value={values.address}
              onChange={update('address')}
            />
          )}
        </Field>
        <div className="checkout-form__row">
          <Field label="City" error={errors.city}>
            {(control) => <input {...control} name="city" autoComplete="address-level2" value={values.city} onChange={update('city')} />}
          </Field>
          <Field label="Postal code" error={errors.postalCode}>
            {(control) => (
              <input
                {...control}
                name="postalCode"
                autoComplete="postal-code"
                value={values.postalCode}
                onChange={update('postalCode')}
              />
            )}
          </Field>
        </div>
        <Field label="Country" error={errors.country}>
          {(control) => (
            <select {...control} name="country" value={values.country} onChange={update('country')}>
              {COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        {submitError && (
          <p role="alert" className="checkout-form__error">
            {submitError}
          </p>
        )}
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? 'Placing order…' : 'Place order'}
        </Button>
      </form>
      <aside>
        <CartSummary totals={totals} showShippingHint={false} />
        <DispatchNote />
      </aside>
    </div>
  );
}
