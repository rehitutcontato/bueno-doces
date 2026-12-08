import { useMemo, useState } from 'react';
import { MessageCircle, Minus, Plus, Check } from 'lucide-react';
import { BRAND, FLAVORS, buildWhatsAppUrl } from '../data/catalog';

const MODES = [
  { id: 'order', label: 'Encomendar bolo' },
  { id: 'availability', label: 'Ver disponibilidade' },
  { id: 'chat', label: 'Quero conhecer' },
];

const AVAILABILITY_OPTIONS = [
  { id: 'bolo-de-pote', label: 'Bolos de pote (sabores do dia)' },
  { id: 'cone-trufado', label: 'Cones trufados' },
  { id: 'sazonais', label: 'Morangos, panetones e novidades' },
];

export default function WhatsAppOrderForm({ mode, setMode, quantities, onUpdateQuantity }) {
  const [customerName, setCustomerName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [deliveryType, setDeliveryType] = useState('delivery');
  const [checkedProducts, setCheckedProducts] = useState(['bolo-de-pote']);
  const [chatNote, setChatNote] = useState('');

  const toggleProduct = (id) => {
    setCheckedProducts((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((item) => item !== id) : prev) : [...prev, id]
    );
  };

  const orderSummary = useMemo(() => {
    const items = FLAVORS.filter((f) => (quantities[f.id] || 0) > 0).map((f) => ({
      ...f,
      qty: quantities[f.id],
      subtotal: quantities[f.id] * f.price,
    }));
    const totalCount = items.reduce((acc, it) => acc + it.qty, 0);
    const totalPrice = items.reduce((acc, it) => acc + it.subtotal, 0);
    return { items, totalCount, totalPrice };
  }, [quantities]);

  const generatedMessage = useMemo(() => {
    const greeting = customerName.trim() ? `Olá, Bueno Doces! Aqui é ${customerName.trim()}.` : 'Olá, Bueno Doces!';
    const placeLine = neighborhood.trim()
      ? `\nBairro em Santa Bárbara d'Oeste: ${neighborhood.trim()}.`
      : '';

    if (mode === 'order') {
      if (orderSummary.items.length === 0) {
        return `${greeting} Vim pelo site e gostaria de encomendar um bolo de pote.${placeLine}`;
      }
      const list = orderSummary.items
        .map((it) => `• ${it.qty}x Bolo de Pote ${it.name} (R$ ${it.subtotal},00)`)
        .join('\n');
      const deliveryLine =
        deliveryType === 'delivery' ? 'Preferência: Delivery.' : 'Preferência: Retirada / combinar entrega.';
      return `${greeting} Vim pelo site e gostaria de encomendar:\n\n${list}\n\nTotal estimado: R$ ${orderSummary.totalPrice},00\n${deliveryLine}${placeLine}`;
    }

    if (mode === 'availability') {
      const selectedLabels = AVAILABILITY_OPTIONS.filter((o) => checkedProducts.includes(o.id)).map((o) => o.label);
      return `${greeting} Vim pelo site para conferir a disponibilidade de hoje para: ${selectedLabels.join(', ')}.${placeLine}`;
    }

    const extra = chatNote.trim() ? `\n\nObservação: ${chatNote.trim()}` : '';
    return `${greeting} Vim pelo site, ainda não conheço muita coisa. Poderia me ajudar a escolher?${extra}`;
  }, [mode, customerName, neighborhood, deliveryType, orderSummary, checkedProducts, chatNote]);

  const whatsappHref = buildWhatsAppUrl(generatedMessage);

  return (
    <section id="pedido" className="order-section" aria-labelledby="pedido-heading">
      <div className="container order-shell">
        <div className="order-header">
          <h2 id="pedido-heading" className="section-heading">
            Peça agora pelo WhatsApp
          </h2>
          <p className="body-text order-intro">
            Escolha como prefere falar com a nossa cozinha em Santa Bárbara d'Oeste. Sua mensagem já vai pronta e
            organizada.
          </p>
        </div>

        <div className="order-panel">
          <div className="segmented-control" role="tablist" aria-label="Tipo de atendimento no WhatsApp">
            {MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  id={`tab-${m.id}`}
                  aria-selected={active}
                  aria-controls={`panel-${m.id}`}
                  className={`segmented-tab${active ? ' is-active' : ''}`}
                  onClick={() => setMode(m.id)}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* All 3 tab panels stay in the DOM via hidden={!active} for full SEO & accessibility */}
          <div
            id="panel-order"
            role="tabpanel"
            aria-labelledby="tab-order"
            hidden={mode !== 'order'}
            className="order-tabpanel"
          >
            <p className="field-label">Selecione os sabores de bolo de pote (R$ 15 cada)</p>
            <div className="flavor-picker-list">
              {FLAVORS.map((flavor) => {
                const qty = quantities[flavor.id] || 0;
                return (
                  <div key={flavor.id} className={`flavor-picker-row${qty > 0 ? ' has-qty' : ''}`}>
                    <div className="flavor-picker-info">
                      <span className="flavor-picker-name">{flavor.name}</span>
                      <span className="flavor-picker-price">R$ {flavor.price}</span>
                    </div>
                    <div className="qty-stepper" aria-label={`Quantidade de ${flavor.name}`}>
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label={`Remover um ${flavor.name}`}
                        disabled={qty === 0}
                        onClick={() => onUpdateQuantity(flavor.id, -1)}
                      >
                        <Minus size={15} strokeWidth={2.2} />
                      </button>
                      <span className="qty-value">{qty}</span>
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label={`Adicionar um ${flavor.name}`}
                        onClick={() => onUpdateQuantity(flavor.id, 1)}
                      >
                        <Plus size={15} strokeWidth={2.2} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="delivery-toggle" role="radiogroup" aria-label="Forma de recebimento">
              <label className={`radio-pill${deliveryType === 'delivery' ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="deliveryType"
                  value="delivery"
                  checked={deliveryType === 'delivery'}
                  onChange={() => setDeliveryType('delivery')}
                />
                <span>Quero delivery</span>
              </label>
              <label className={`radio-pill${deliveryType === 'pickup' ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="deliveryType"
                  value="pickup"
                  checked={deliveryType === 'pickup'}
                  onChange={() => setDeliveryType('pickup')}
                />
                <span>Combinar retirada</span>
              </label>
            </div>

            {orderSummary.totalCount > 0 && (
              <div className="order-subtotal-bar">
                <span>
                  {orderSummary.totalCount} {orderSummary.totalCount === 1 ? 'pote selecionado' : 'potes selecionados'}
                </span>
                <strong className="tabular-price">R$ {orderSummary.totalPrice},00</strong>
              </div>
            )}
          </div>

          <div
            id="panel-availability"
            role="tabpanel"
            aria-labelledby="tab-availability"
            hidden={mode !== 'availability'}
            className="order-tabpanel"
          >
            <p className="field-label">O que você gostaria de conferir hoje?</p>
            <div className="check-list">
              {AVAILABILITY_OPTIONS.map((opt) => {
                const isChecked = checkedProducts.includes(opt.id);
                return (
                  <label key={opt.id} className={`check-row${isChecked ? ' is-checked' : ''}`}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleProduct(opt.id)}
                    />
                    <span className="check-box" aria-hidden="true">
                      {isChecked && <Check size={13} strokeWidth={2.8} />}
                    </span>
                    <span className="check-label">{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div
            id="panel-chat"
            role="tabpanel"
            aria-labelledby="tab-chat"
            hidden={mode !== 'chat'}
            className="order-tabpanel"
          >
            <p className="body-text chat-welcome">
              Primeira vez por aqui? A gente te ajuda a escolher o sabor perfeito para o seu momento.
            </p>
            <label className="input-group" htmlFor="chat-note">
              <span className="field-label">Quer contar alguma preferência? (opcional)</span>
              <input
                id="chat-note"
                type="text"
                className="text-input"
                placeholder="Ex.: prefiro menos doce, adoro chocolate..."
                value={chatNote}
                onChange={(e) => setChatNote(e.target.value)}
                enterKeyHint="send"
              />
            </label>
          </div>

          {/* Shared lightweight contact fields for Order & Availability */}
          {mode !== 'chat' && (
            <div className="input-row">
              <label className="input-group" htmlFor="customer-name">
                <span className="field-label">Seu nome (opcional)</span>
                <input
                  id="customer-name"
                  type="text"
                  className="text-input"
                  placeholder="Como podemos te chamar?"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  autoComplete="given-name"
                />
              </label>
              <label className="input-group" htmlFor="customer-neighborhood">
                <span className="field-label">Bairro em SBO (opcional)</span>
                <input
                  id="customer-neighborhood"
                  type="text"
                  className="text-input"
                  placeholder="Ex.: Centro, Mollon, Cidade Nova..."
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                />
              </label>
            </div>
          )}

          <div className="message-preview" aria-live="polite">
            <span className="preview-caption">Mensagem pronta para {BRAND.whatsappDisplay}</span>
            <p className="preview-body">{generatedMessage}</p>
          </div>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="primary-cta order-submit"
          >
            <MessageCircle size={19} strokeWidth={2.1} aria-hidden="true" />
            <span>
              {mode === 'order'
                ? 'Enviar encomenda no WhatsApp'
                : mode === 'availability'
                  ? 'Conferir disponibilidade no WhatsApp'
                  : 'Iniciar conversa no WhatsApp'}
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
