import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { getColorway, getProduct } from '../data/products';
import { shippingFor, subtotalOf } from '../lib/commerce';
import { cx, formatPrice } from '../lib/format';
import { prefersReducedMotion, scrollToId } from '../lib/scroll';
import type { BagLine, CheckoutFields, DeliveryMethod } from '../lib/types';
import {
  EMPTY_CHECKOUT_FIELDS,
  createOrderNumber,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  validateCheckout,
} from '../lib/validation';
import { useBodyScrollLock, useEscape, useFocusTrap } from '../hooks/useOverlay';
import { useShop } from '../store/ShopContext';
import { Wordmark } from './Marks';

const COUNTRIES = [
  'United States',
  'Canada',
  'United Kingdom',
  'Ireland',
  'France',
  'Germany',
  'Netherlands',
  'Spain',
  'Italy',
  'Sweden',
  'Denmark',
  'Australia',
  'New Zealand',
  'Japan',
  'Singapore',
] as const;

const FIELD_ORDER: readonly (keyof CheckoutFields)[] = [
  'email',
  'firstName',
  'lastName',
  'address',
  'city',
  'postalCode',
  'country',
  'cardName',
  'cardNumber',
  'cardExpiry',
  'cardCvc',
];

const FIELD_LABELS: Record<keyof CheckoutFields, string> = {
  email: 'Email',
  firstName: 'First name',
  lastName: 'Last name',
  address: 'Street address',
  city: 'City',
  postalCode: 'Postal code',
  country: 'Country',
  delivery: 'Delivery method',
  cardName: 'Name on card',
  cardNumber: 'Card number',
  cardExpiry: 'Expiry',
  cardCvc: 'Security code',
};

interface PlacedOrder {
  readonly number: string;
  readonly lines: readonly BagLine[];
  readonly email: string;
  readonly name: string;
  readonly address: string;
  readonly city: string;
  readonly postalCode: string;
  readonly country: string;
  readonly delivery: DeliveryMethod;
  readonly cardLast4: string;
  readonly subtotal: number;
  readonly shipping: number;
  readonly total: number;
}

type FieldElement = HTMLInputElement | HTMLSelectElement | null;

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
  hint?: string;
  type?: 'text' | 'email';
  inputMode?: 'text' | 'email' | 'numeric';
  autoComplete?: string;
  placeholder?: string;
  maxLength?: number;
  className?: string;
  name?: string;
  inputRef?: (element: FieldElement) => void;
}

function TextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  type = 'text',
  inputMode,
  autoComplete,
  placeholder,
  maxLength,
  className,
  name,
  inputRef,
}: TextFieldProps) {
  const describedBy =
    [error ? `${id}-error` : hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cx('form-field', error && 'has-error', className)}>
      <label htmlFor={id}>{label}</label>
      <input
        ref={inputRef}
        id={id}
        name={name ?? id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          <CircleAlert size={15} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Checkout() {
  const { state, clearBag, closeCheckout, openCart } = useShop();
  const overlayRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fieldRefs = useRef<Partial<Record<keyof CheckoutFields, FieldElement>>>({});
  const timerRef = useRef<number | null>(null);

  const [fields, setFields] = useState<CheckoutFields>(EMPTY_CHECKOUT_FIELDS);
  const [touched, setTouched] = useState<Partial<Record<keyof CheckoutFields, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [order, setOrder] = useState<PlacedOrder | null>(null);

  useBodyScrollLock(true);
  useEscape(true, closeCheckout);
  useFocusTrap(overlayRef, true);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!order) return;
    scrollRef.current?.scrollTo({ top: 0 });
    confirmRef.current?.focus({ preventScroll: true });
  }, [order]);

  const errors = useMemo(() => validateCheckout(fields), [fields]);
  const errorKeys = FIELD_ORDER.filter((key) => errors[key]);
  const demoExpiry = useMemo(
    () => `12/${String((new Date().getFullYear() + 3) % 100).padStart(2, '0')}`,
    [],
  );

  const showError = (key: keyof CheckoutFields): string | undefined =>
    attempted || touched[key] ? errors[key] : undefined;

  function updateField<K extends keyof CheckoutFields>(key: K, value: CheckoutFields[K]) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  const touch = (key: keyof CheckoutFields) => () => {
    setTouched((current) => (current[key] ? current : { ...current, [key]: true }));
  };

  const setFieldRef = (key: keyof CheckoutFields) => (element: FieldElement) => {
    fieldRefs.current[key] = element;
  };

  const subtotal = subtotalOf(state.bag);
  const shipping = shippingFor(subtotal, fields.delivery);
  const total = subtotal + shipping;
  const standardCost = shippingFor(subtotal, 'standard');
  const expressCost = shippingFor(subtotal, 'express');

  const fillDemoCard = () => {
    setFields((current) => ({
      ...current,
      cardName:
        current.cardName.trim() ||
        `${current.firstName} ${current.lastName}`.trim() ||
        'Demo Shopper',
      cardNumber: '4242 4242 4242 4242',
      cardExpiry: demoExpiry,
      cardCvc: '424',
    }));
  };

  const placeOrder = (snapshot: CheckoutFields) => {
    const lines = [...state.bag];
    const orderSubtotal = subtotalOf(lines);
    const orderShipping = shippingFor(orderSubtotal, snapshot.delivery);
    setPlacing(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setOrder({
        number: createOrderNumber(),
        lines,
        email: snapshot.email.trim(),
        name: `${snapshot.firstName.trim()} ${snapshot.lastName.trim()}`,
        address: snapshot.address.trim(),
        city: snapshot.city.trim(),
        postalCode: snapshot.postalCode.trim().toUpperCase(),
        country: snapshot.country,
        delivery: snapshot.delivery,
        cardLast4: digitsOnly(snapshot.cardNumber).slice(-4),
        subtotal: orderSubtotal,
        shipping: orderShipping,
        total: orderSubtotal + orderShipping,
      });
      // Drop any entered card data as soon as the demo order is placed.
      setFields(EMPTY_CHECKOUT_FIELDS);
      setPlacing(false);
      setAttempted(false);
      setTouched({});
      clearBag();
    }, 700);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (placing) return;
    setAttempted(true);
    const nextErrors = validateCheckout(fields);
    const firstInvalid = FIELD_ORDER.find((key) => nextErrors[key]);
    if (firstInvalid) {
      window.requestAnimationFrame(() => {
        const target = fieldRefs.current[firstInvalid];
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({
          block: 'center',
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        });
      });
      return;
    }
    if (state.bag.length === 0) return;
    placeOrder(fields);
  };

  const backToBag = () => {
    closeCheckout();
    openCart('bag');
  };

  const handleDone = () => {
    closeCheckout();
    scrollToId('shop');
  };

  const countryError = showError('country');

  return (
    <div
      className="checkout-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={order ? 'confirm-title' : 'checkout-title'}
      ref={overlayRef}
    >
      <div className="checkout-bar">
        <div className="checkout-bar-left">
          <Wordmark className="checkout-word" />
          <span className="checkout-demo-pill">Demo checkout</span>
        </div>
        <button
          type="button"
          className="icon-btn checkout-close"
          onClick={closeCheckout}
          aria-label="Close checkout"
          data-autofocus
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="checkout-scroll" ref={scrollRef}>
        {order ? (
          <div className="confirm" ref={confirmRef} tabIndex={-1}>
            <span className="confirm-mark" aria-hidden="true">
              <CircleCheck size={38} strokeWidth={2.2} />
            </span>
            <h2 id="confirm-title" className="confirm-title">
              Order placed — in demo.
            </h2>
            <p className="confirm-lede">
              This was a demo checkout. No payment was taken, no email was sent and nothing will
              ship. Your bag is now empty.
            </p>

            <div className="confirm-card">
              <dl className="confirm-facts">
                <div>
                  <dt>Order number</dt>
                  <dd>{order.number}</dd>
                </div>
                <div>
                  <dt>Demo receipt to</dt>
                  <dd>{order.email}</dd>
                </div>
                <div>
                  <dt>Delivering to</dt>
                  <dd>
                    {order.name}, {order.address}, {order.city} {order.postalCode}, {order.country}
                  </dd>
                </div>
                <div>
                  <dt>Delivery</dt>
                  <dd>
                    {order.delivery === 'express'
                      ? 'Express · 1–2 business days (demo)'
                      : 'Standard · 3–5 business days (demo)'}
                  </dd>
                </div>
                <div>
                  <dt>Payment</dt>
                  <dd>Demo card ending {order.cardLast4}</dd>
                </div>
              </dl>
            </div>

            <h3 className="confirm-sub">In this demo order</h3>
            <ul className="confirm-lines">
              {order.lines.map((line) => {
                const product = getProduct(line.productId);
                const color = getColorway(product, line.colorId);
                return (
                  <li key={line.key}>
                    <span>
                      <strong>{product.name}</strong>
                      <small>
                        {color.name} · {line.size} · Qty {line.qty}
                      </small>
                    </span>
                    <span className="confirm-line-price">
                      {formatPrice(product.price * line.qty)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <dl className="summary-totals confirm-totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatPrice(order.subtotal)}</dd>
              </div>
              <div>
                <dt>Delivery</dt>
                <dd>{order.shipping === 0 ? 'Free' : formatPrice(order.shipping)}</dd>
              </div>
              <div className="summary-total">
                <dt>Demo total (not charged)</dt>
                <dd>{formatPrice(order.total)}</dd>
              </div>
            </dl>

            <div className="confirm-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={handleDone}>
                Continue shopping
              </button>
              <button type="button" className="btn btn-outline btn-lg" onClick={closeCheckout}>
                Close
              </button>
            </div>
          </div>
        ) : state.bag.length === 0 ? (
          <div className="confirm confirm--empty">
            <h2 id="checkout-title" className="confirm-title">
              Your bag is empty.
            </h2>
            <p className="confirm-lede">
              Add a piece to your bag before starting the demo checkout.
            </p>
            <button type="button" className="btn btn-primary btn-lg" onClick={handleDone}>
              Back to the drop
            </button>
          </div>
        ) : (
          <div className="shell checkout-grid">
            <form
              id="checkout-form"
              className="checkout-form"
              noValidate
              onSubmit={handleSubmit}
              aria-labelledby="checkout-title"
            >
              <div className="checkout-intro">
                <h1 id="checkout-title" className="checkout-title">
                  Checkout
                </h1>
                <p>Three short sections. No account needed — and nothing is charged.</p>
              </div>

              {attempted && errorKeys.length > 0 ? (
                <div className="form-alert" role="alert">
                  <CircleAlert size={20} aria-hidden="true" />
                  <div>
                    <strong>
                      {errorKeys.length === 1
                        ? 'One field needs a quick fix.'
                        : `${errorKeys.length} fields need a quick fix.`}
                    </strong>
                    <p>{errorKeys.map((key) => FIELD_LABELS[key]).join(', ')}</p>
                  </div>
                </div>
              ) : null}

              <fieldset className="co-fieldset" disabled={placing}>
                <legend className="co-legend">
                  <span className="co-step" aria-hidden="true">
                    01
                  </span>
                  Contact
                </legend>
                <div className="form-grid">
                  <TextField
                    id="co-email"
                    label="Email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="span-2"
                    value={fields.email}
                    onChange={(value) => updateField('email', value)}
                    onBlur={touch('email')}
                    error={showError('email')}
                    hint="Used for the demo receipt only."
                    inputRef={setFieldRef('email')}
                  />
                </div>
              </fieldset>

              <fieldset className="co-fieldset" disabled={placing}>
                <legend className="co-legend">
                  <span className="co-step" aria-hidden="true">
                    02
                  </span>
                  Delivery
                </legend>
                <div className="form-grid">
                  <TextField
                    id="co-first"
                    label="First name"
                    autoComplete="given-name"
                    value={fields.firstName}
                    onChange={(value) => updateField('firstName', value)}
                    onBlur={touch('firstName')}
                    error={showError('firstName')}
                    inputRef={setFieldRef('firstName')}
                  />
                  <TextField
                    id="co-last"
                    label="Last name"
                    autoComplete="family-name"
                    value={fields.lastName}
                    onChange={(value) => updateField('lastName', value)}
                    onBlur={touch('lastName')}
                    error={showError('lastName')}
                    inputRef={setFieldRef('lastName')}
                  />
                  <TextField
                    id="co-address"
                    label="Street address"
                    autoComplete="address-line1"
                    placeholder="12 Sample Room Lane"
                    className="span-2"
                    value={fields.address}
                    onChange={(value) => updateField('address', value)}
                    onBlur={touch('address')}
                    error={showError('address')}
                    inputRef={setFieldRef('address')}
                  />
                  <TextField
                    id="co-city"
                    label="City"
                    autoComplete="address-level2"
                    value={fields.city}
                    onChange={(value) => updateField('city', value)}
                    onBlur={touch('city')}
                    error={showError('city')}
                    inputRef={setFieldRef('city')}
                  />
                  <TextField
                    id="co-postal"
                    label="Postal code"
                    autoComplete="postal-code"
                    value={fields.postalCode}
                    onChange={(value) => updateField('postalCode', value)}
                    onBlur={touch('postalCode')}
                    error={showError('postalCode')}
                    inputRef={setFieldRef('postalCode')}
                  />

                  <div className={cx('form-field', 'span-2', countryError && 'has-error')}>
                    <label htmlFor="co-country">Country</label>
                    <select
                      id="co-country"
                      ref={setFieldRef('country')}
                      value={fields.country}
                      onChange={(event) => updateField('country', event.target.value)}
                      onBlur={touch('country')}
                      autoComplete="country-name"
                      aria-invalid={countryError ? true : undefined}
                      aria-describedby={countryError ? 'co-country-error' : undefined}
                    >
                      {COUNTRIES.map((country) => (
                        <option key={country} value={country}>
                          {country}
                        </option>
                      ))}
                    </select>
                    {countryError ? (
                      <p className="field-error" id="co-country-error">
                        <CircleAlert size={15} aria-hidden="true" />
                        <span>{countryError}</span>
                      </p>
                    ) : null}
                  </div>

                  <div className="form-field span-2">
                    <span className="field-legend" id="delivery-legend">
                      Delivery method
                    </span>
                    <div
                      className="delivery-options"
                      role="radiogroup"
                      aria-labelledby="delivery-legend"
                    >
                      <label
                        className={cx(
                          'delivery-option',
                          fields.delivery === 'standard' && 'is-selected',
                        )}
                      >
                        <input
                          type="radio"
                          name="delivery"
                          value="standard"
                          checked={fields.delivery === 'standard'}
                          onChange={() => updateField('delivery', 'standard')}
                        />
                        <span className="delivery-text">
                          <strong>Standard</strong>
                          <small>3–5 business days · demo estimate</small>
                        </span>
                        <span className="delivery-price">
                          {standardCost === 0 ? 'Free' : formatPrice(standardCost)}
                        </span>
                      </label>
                      <label
                        className={cx(
                          'delivery-option',
                          fields.delivery === 'express' && 'is-selected',
                        )}
                      >
                        <input
                          type="radio"
                          name="delivery"
                          value="express"
                          checked={fields.delivery === 'express'}
                          onChange={() => updateField('delivery', 'express')}
                        />
                        <span className="delivery-text">
                          <strong>Express</strong>
                          <small>1–2 business days · demo estimate</small>
                        </span>
                        <span className="delivery-price">{formatPrice(expressCost)}</span>
                      </label>
                    </div>
                  </div>
                </div>
              </fieldset>

              <fieldset className="co-fieldset" disabled={placing}>
                <legend className="co-legend">
                  <span className="co-step" aria-hidden="true">
                    03
                  </span>
                  Payment
                </legend>

                <div className="demo-banner" role="note">
                  <Info size={20} aria-hidden="true" />
                  <div>
                    <strong>This is a demo checkout — don’t enter a real card.</strong>
                    <p>
                      Use <code>4242 4242 4242 4242</code>, a future expiry (like{' '}
                      <code>{demoExpiry}</code>) and any 3-digit CVC. Card fields are never stored
                      or sent anywhere.
                    </p>
                    <button type="button" className="text-link demo-fill" onClick={fillDemoCard}>
                      Fill demo card
                    </button>
                  </div>
                </div>

                <div className="form-grid">
                  <TextField
                    id="co-card-name"
                    label="Name on card"
                    name="demo-card-name"
                    autoComplete="off"
                    className="span-2"
                    value={fields.cardName}
                    onChange={(value) => updateField('cardName', value)}
                    onBlur={touch('cardName')}
                    error={showError('cardName')}
                    inputRef={setFieldRef('cardName')}
                  />
                  <TextField
                    id="co-card-number"
                    label="Card number"
                    name="demo-card-number"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="4242 4242 4242 4242"
                    maxLength={19}
                    className="span-2"
                    value={fields.cardNumber}
                    onChange={(value) => updateField('cardNumber', formatCardNumber(value))}
                    onBlur={touch('cardNumber')}
                    error={showError('cardNumber')}
                    inputRef={setFieldRef('cardNumber')}
                  />
                  <TextField
                    id="co-card-expiry"
                    label="Expiry"
                    name="demo-card-expiry"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="MM/YY"
                    maxLength={5}
                    value={fields.cardExpiry}
                    onChange={(value) => updateField('cardExpiry', formatExpiry(value))}
                    onBlur={touch('cardExpiry')}
                    error={showError('cardExpiry')}
                    inputRef={setFieldRef('cardExpiry')}
                  />
                  <TextField
                    id="co-card-cvc"
                    label="Security code (CVC)"
                    name="demo-card-cvc"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="123"
                    maxLength={4}
                    value={fields.cardCvc}
                    onChange={(value) => updateField('cardCvc', digitsOnly(value).slice(0, 4))}
                    onBlur={touch('cardCvc')}
                    error={showError('cardCvc')}
                    inputRef={setFieldRef('cardCvc')}
                  />
                </div>
              </fieldset>
            </form>

            <aside className="checkout-summary" aria-label="Order summary">
              <h2 className="summary-title">Order summary</h2>
              <ul className="summary-lines">
                {state.bag.map((line) => {
                  const product = getProduct(line.productId);
                  const color = getColorway(product, line.colorId);
                  return (
                    <li key={line.key} className="summary-line">
                      <span
                        className="summary-thumb"
                        style={{ background: product.stage.bg, color: product.stage.ink }}
                        aria-hidden="true"
                      >
                        <span style={{ background: color.hex }} />
                      </span>
                      <span className="summary-text">
                        <strong>{product.name}</strong>
                        <small>
                          {color.name} · {line.size} · Qty {line.qty}
                        </small>
                      </span>
                      <span className="summary-price">
                        {formatPrice(product.price * line.qty)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <dl className="summary-totals">
                <div>
                  <dt>Subtotal</dt>
                  <dd>{formatPrice(subtotal)}</dd>
                </div>
                <div>
                  <dt>Delivery ({fields.delivery === 'express' ? 'Express' : 'Standard'})</dt>
                  <dd>{shipping === 0 ? 'Free' : formatPrice(shipping)}</dd>
                </div>
                <div className="summary-total">
                  <dt>Total</dt>
                  <dd>{formatPrice(total)}</dd>
                </div>
              </dl>

              <p className="summary-note">
                Demo checkout — no tax is calculated and no payment is taken.
              </p>

              <button
                type="submit"
                form="checkout-form"
                className="btn btn-primary btn-lg btn-block"
                disabled={placing}
                aria-busy={placing}
              >
                {placing ? 'Placing demo order…' : `Place demo order — ${formatPrice(total)}`}
              </button>
              <button
                type="button"
                className="btn btn-quiet btn-block"
                onClick={backToBag}
                disabled={placing}
              >
                Back to bag
              </button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
