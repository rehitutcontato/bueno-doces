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

  // Order form state lifted so "Quero este sabor" pre-fills seamlessly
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

  // Scroll listener mapping Hero + 4-Flavor Runway directly to 3D choreography [0 .. 4.85]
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

      // Complete 3D fade-out cleanly before Craft section reaches the top header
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

  const handleStageReady = useCallback(() => {
    setModelReady(true);
  }, []);

  return (
    <div className="page-root">
      {/* Single-line luxury patisserie header bleeding cleanly over the hero */}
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

          {/* Sticky Foreground Content Layer: Hero transitions smoothly into the 4 Flavors */}
          <div className="sticky-viewport">
            {/* HERO LAYER */}
            <section
              className={`hero-layer${inFlavorsStage ? ' is-away' : ''}`}
              aria-label="Apresentação Bueno Doces"
            >
              {/* Monumental layered display typography behind the grounded 3D Red Velvet pot */}
              <div className="hero-backdrop-type" aria-hidden="true">
                <span className="hero-ghost-word">Bueno</span>
                <span className="hero-ghost-word hero-ghost-word-lower">Doces</span>
              </div>

              <div className="container hero-horizon">
                <h1 className="hero-title">Bueno Doces</h1>
                <p className="hero-subtitle">
                  O melhor bolo de pote de Santa Bárbara d'Oeste. Camadas artesanais feitas no capricho e entregues
                  na sua porta.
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

              {/* Minimal connected flavor selector bar along the bottom of the showcase */}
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
                        <span className="flavor-rail-dot" style={{ backgroundColor: flavor.accent }} aria-hidden="true" />
                        <span>{flavor.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* EDITORIAL BRAND STATEMENT */}
        <section className="craft-section" aria-labelledby="craft-heading">
          <div className="container craft-inner">
            <h2 id="craft-heading" className="craft-statement">
              O melhor bolo de pote de Santa Bárbara d'Oeste.
            </h2>
            <p className="body-text craft-body">
              Cada pote da Bueno Doces nasce em fornadas pequenas, com massa úmida de verdade, recheios cremosos sem
              exagero de açúcar e acabamento caprichado do fundo até a tampa. Tudo preparado na nossa confeitaria por
              delivery para chegar geladinho e impecável na sua mesa.
            </p>
            <div className="craft-details">
              <div className="craft-detail-item">
                <h3 className="detail-title">Quatro sabores fixos</h3>
                <p className="body-text detail-copy">
                  Red Velvet, Brigadeiro, Ninho com Nutella e Prestígio sempre no padrão da casa por R$ 15 cada.
                </p>
              </div>
              <div className="craft-detail-item">
                <h3 className="detail-title">Confeitaria por delivery</h3>
                <p className="body-text detail-copy">
                  Atendimento ágil em Santa Bárbara d'Oeste pelo WhatsApp, tanto para pronta entrega quanto encomendas.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* COLLAPSIBLE SEASONAL & EXTRAS SECTION */}
        <SeasonalSection onAskAvailability={handleAskAvailability} />

        {/* INTERACTIVE WHATSAPP CONVERSION FORM */}
        <WhatsAppOrderForm
          mode={orderMode}
          setMode={setOrderMode}
          quantities={quantities}
          onUpdateQuantity={handleUpdateQuantity}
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
      </footer>
    </div>
  );
}
