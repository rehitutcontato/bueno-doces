import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Instagram, MessageCircle } from 'lucide-react';
import CakeStage3D from './components/CakeStage3D';
import SeasonalSection from './components/SeasonalSection';
import WhatsAppOrderForm from './components/WhatsAppOrderForm';
import { BRAND, FLAVORS } from './data/catalog';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export default function App() {
  const runwayRef = useRef(null);
  const scrollProgressRef = useRef(0);

  const [isClient, setIsClient] = useState(false);
  const [scrolledHeader, setScrolledHeader] = useState(false);
  const [activeFlavorIndex, setActiveFlavorIndex] = useState(0);
  const [inFlavorsStage, setInFlavorsStage] = useState(false);
  const [stageOpacity, setStageOpacity] = useState(1);
  const [modelReady, setModelReady] = useState(false);

  const [orderMode, setOrderMode] = useState('order');
  const [quantities, setQuantities] = useState({
    'red-velvet': 1,
    brigadeiro: 0,
    'ninho-nutella': 0,
    prestigio: 0,
  });

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    const updateScroll = () => {
      const runway = runwayRef.current;
      if (!runway) return;

      const y = window.scrollY;
      setScrolledHeader(y > 32);

      const vh = window.innerHeight || 1;
      const runwayTop = runway.offsetTop;
      const runwayHeight = runway.offsetHeight;
      const scrollableSpan = Math.max(1, runwayHeight - vh);
      const rawRatio = clamp((y - runwayTop) / scrollableSpan, 0, 1);

      const progress = rawRatio * 4.85;
      scrollProgressRef.current = progress;

      setInFlavorsStage(progress >= 0.62 && progress <= 4.25);

      const flavorIdx = clamp(Math.round(progress - 1.0), 0, FLAVORS.length - 1);
      setActiveFlavorIndex(flavorIdx);

      const exitFade = progress > 4.05 ? clamp(1 - (progress - 4.05) / 0.32, 0, 1) : 1;
      setStageOpacity(exitFade);
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  const scrollToFlavor = useCallback((index) => {
    const runway = runwayRef.current;
    if (!runway) return;
    const vh = window.innerHeight || 1;
    const scrollableSpan = Math.max(1, runway.offsetHeight - vh);
    const targetProgress = 1.0 + index;
    const targetY = runway.offsetTop + (targetProgress / 4.85) * scrollableSpan;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const scrollToOrder = useCallback(() => {
    const el = document.getElementById('pedido');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSelectFlavorForOrder = useCallback(
    (flavorId) => {
      setOrderMode('order');
      setQuantities((prev) => ({
        ...prev,
        [flavorId]: Math.max(1, prev[flavorId] || 0),
      }));
      scrollToOrder();
    },
    [scrollToOrder]
  );

  const handleAskAvailability = useCallback(() => {
    setOrderMode('availability');
    scrollToOrder();
  }, [scrollToOrder]);

  const handleUpdateQuantity = useCallback((flavorId, delta) => {
    setQuantities((prev) => ({
      ...prev,
      [flavorId]: Math.max(0, Math.min(20, (prev[flavorId] || 0) + delta)),
    }));
  }, []);

  const handleApplyCombo = useCallback((comboItems) => {
    setQuantities({ ...comboItems });
  }, []);

  const handleStageReady = useCallback(() => {
    setModelReady(true);
  }, []);

  return (
    <div className="page-root">
      {/* Subtle artisanal paper grain texture across the warm beige canvas */}
      <div className="paper-grain" aria-hidden="true" />

      {/* Single-line luxury patisserie header */}
      <header className={`site-header${scrolledHeader ? ' is-scrolled' : ''}`}>
        <div className="container header-inner">
          <a href="#topo" className="brand-wordmark" aria-label="Bueno Doces, início">
            <img
              src="/images/bueno-doces-logo.webp"
              alt=""
              width="34"
              height="34"
              className="brand-emblem"
              aria-hidden="true"
            />
            <span>Bueno Doces</span>
          </a>

          <nav className="site-nav" aria-label="Navegação principal">
            <button type="button" className="nav-link" onClick={() => scrollToFlavor(0)}>
              Sabores
            </button>
            <a href="#sazonais" className="nav-link">
              Sazonais
            </a>
            <a href="#pedido" className="nav-cta">
              Pedir agora
            </a>
          </nav>
        </div>
      </header>

      <main id="topo">
        {/* Continuous Hero + 4-Flavor 3D Scroll Choreography Runway */}
        <div ref={runwayRef} className="story-runway">
          {/* Persistent fixed WebGL 3D Cake Stage */}
          <div
            className={`stage-layer${modelReady ? ' is-ready' : ''}`}
            style={{ opacity: stageOpacity, pointerEvents: stageOpacity < 0.08 ? 'none' : 'auto' }}
          >
            {isClient && (
              <CakeStage3D
                scrollProgressRef={scrollProgressRef}
                activeFlavorIndex={activeFlavorIndex}
                onReady={handleStageReady}
              />
            )}
          </div>

          {/* Sticky Foreground Content Layer */}
          <div className="sticky-viewport">
            {/* HERO LAYER */}
            <section
              className={`hero-layer${inFlavorsStage ? ' is-away' : ''}`}
              aria-label="Apresentação Bueno Doces"
            >
              {/* Tactile roasted cocoa beans & dark chocolate curls framing the hero margins */}
              <img
                src="/images/overlay-cacau-graos.webp"
                alt=""
                aria-hidden="true"
                className="botanical-overlay overlay-hero-left"
                decoding="async"
              />
              <img
                src="/images/overlay-raspas-chocolate.webp"
                alt=""
                aria-hidden="true"
                className="botanical-overlay overlay-hero-right"
                decoding="async"
              />

              {/* Monumental layered display typography behind the grounded 3D Red Velvet pot */}
              <div className="hero-backdrop-type" aria-hidden="true">
                <span className="hero-ghost-word">Bueno</span>
                <span className="hero-ghost-word hero-ghost-word-lower">Doces</span>
              </div>

              <div className="container hero-horizon">
                <h1 className="hero-title">Bueno Doces</h1>
                <p className="hero-subtitle">
                  O melhor bolo de pote de Santa Bárbara d'Oeste. Massa úmida de verdade, recheio generoso e entrega
                  geladinha na sua porta.
                </p>
                <div className="hero-action-wrap">
                  <button type="button" className="primary-cta" onClick={scrollToOrder}>
                    <span>Encomendar no WhatsApp</span>
                    <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            {/* 4-FLAVOR EDITORIAL OVERLAY LAYER */}
            <section
              id="sabores"
              className={`flavors-layer${inFlavorsStage ? ' is-visible' : ''}`}
              aria-label="Sabores de Bolo de Pote"
            >
              <div className="container flavors-grid">
                <div className="flavor-copy-column">
                  {FLAVORS.map((flavor, idx) => {
                    const isActive = activeFlavorIndex === idx;
                    return (
                      <article
                        key={flavor.id}
                        className={`flavor-card${isActive ? ' is-active' : ''}`}
                        aria-hidden={!isActive}
                      >
                        <h2 className="flavor-heading">{flavor.name}</h2>
                        <p className="flavor-price tabular-price">R$ {flavor.price}</p>
                        <p className="body-text flavor-tagline">{flavor.tagline}</p>
                        <p className="body-text flavor-notes">{flavor.notes}</p>
                        <button
                          type="button"
                          className="primary-cta flavor-cta"
                          onClick={() => handleSelectFlavorForOrder(flavor.id)}
                          tabIndex={isActive ? 0 : -1}
                        >
                          <span>Encomendar {flavor.name}</span>
                          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Connected flavor selector rail */}
              <div className="container flavor-rail-wrap">
                <div className="flavor-rail" role="tablist" aria-label="Escolher sabor de bolo de pote">
                  {FLAVORS.map((flavor, idx) => {
                    const isCurrent = activeFlavorIndex === idx;
                    return (
                      <button
                        key={flavor.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        className={`flavor-rail-item${isCurrent ? ' is-current' : ''}`}
                        onClick={() => scrollToFlavor(idx)}
                      >
                        <span
                          className="flavor-rail-dot"
                          style={{ backgroundColor: flavor.accent }}
                          aria-hidden="true"
                        />
                        <span>{flavor.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* EDITORIAL BRAND STATEMENT + REAL KITCHEN PROOF */}
        <section className="craft-section" aria-labelledby="craft-heading">
          <img
            src="/images/overlay-raspas-chocolate.webp"
            alt=""
            aria-hidden="true"
            className="botanical-overlay overlay-craft-curls"
            decoding="async"
          />

          <div className="container craft-layout">
            <div className="craft-story">
              <h2 id="craft-heading" className="craft-statement">
                O melhor bolo de pote de Santa Bárbara d'Oeste.
              </h2>
              <p className="body-text craft-body">
                Na Bueno Doces, cada pote sai em pequenas fornadas para preservar a maciez da massa e o brilho do
                recheio. Sem açúcar exagerado, sem economia nas camadas e sempre geladinho na hora em que chega até
                você.
              </p>

              <div className="craft-details">
                <div className="craft-detail-item">
                  <h3 className="detail-title">Massa úmida e fofinha</h3>
                  <p className="body-text detail-copy">
                    Bolo estruturado no ponto certo para não esfarelar nem encharcar, equilibrando cada colherada.
                  </p>
                </div>
                <div className="craft-detail-item">
                  <h3 className="detail-title">Recheio do topo ao fundo</h3>
                  <p className="body-text detail-copy">
                    Quatro sabores autorais fixos por R$ 15, montados em camadas generosas que entregam sabor real.
                  </p>
                </div>
                <div className="craft-detail-item">
                  <h3 className="detail-title">Delivery em Santa Bárbara d'Oeste</h3>
                  <p className="body-text detail-copy">
                    Peça pelo WhatsApp para pronta entrega do dia ou reserve com antecedência para presentear.
                  </p>
                </div>
              </div>
            </div>

            <figure className="craft-photo-frame">
              <img
                src="/images/bolo-de-pote-brigadeiro-santa-barbara-doeste.webp"
                alt="Bolo de pote artesanal de Brigadeiro com granulado belga preparado na cozinha da Bueno Doces"
                width="641"
                height="572"
                decoding="async"
              />
              <figcaption className="craft-caption">
                Produção real da nossa cozinha em Santa Bárbara d'Oeste.
              </figcaption>
            </figure>
          </div>
        </section>

        {/* COLLAPSIBLE SEASONAL & CONES SECTION */}
        <SeasonalSection onAskAvailability={handleAskAvailability} />

        {/* INTERACTIVE WHATSAPP CONVERSION FORM */}
        <WhatsAppOrderForm
          mode={orderMode}
          setMode={setOrderMode}
          quantities={quantities}
          onUpdateQuantity={handleUpdateQuantity}
          onApplyCombo={handleApplyCombo}
        />
      </main>

      {/* CLEAN LUXURY FOOTER */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="footer-name">{BRAND.name}</span>
            <p className="footer-sub">
              Doceria artesanal por delivery em {BRAND.city}, {BRAND.state}.
            </p>
          </div>

          <div className="footer-links">
            <a
              href={`https://wa.me/${BRAND.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              <MessageCircle size={16} strokeWidth={1.9} aria-hidden="true" />
              <span>{BRAND.whatsappDisplay}</span>
            </a>
            <a
              href={BRAND.instagramUrl}
              target="_blank"
              rel="me noopener noreferrer"
              className="footer-link"
            >
              <Instagram size={16} strokeWidth={1.9} aria-hidden="true" />
              <span>{BRAND.instagramHandle}</span>
            </a>
          </div>
        </div>

        <div className="container footer-credit-bar">
          <p className="footer-credit">
            Desenvolvido por{' '}
            <a
              href="https://www.parvuspace.com.br/"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-credit-link"
            >
              Parvus Corp
            </a>{' '}
            <span className="footer-credit-sep" aria-hidden="true">
              ·
            </span>{' '}
            <a
              href="https://www.parvuspace.com.br/"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-credit-url"
            >
              parvuspace.com.br
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
