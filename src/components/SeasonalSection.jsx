import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SEASONAL_ITEMS } from '../data/catalog';

export default function SeasonalSection({ onAskAvailability }) {
  const [openId, setOpenId] = useState(null);

  const toggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="sazonais" className="seasonal-section" aria-labelledby="sazonais-heading">
      <div className="container seasonal-shell">
        <div className="seasonal-intro">
          <h2 id="sazonais-heading" className="section-heading">
            Cones trufados e edições sazonais
          </h2>
          <p className="body-text seasonal-copy">
            Além dos quatro sabores fixos de bolo de pote, nossa cozinha prepara doces que mudam conforme a safra, a
            semana e as datas comemorativas. Abra cada item para conferir.
          </p>
          <img
            src="/images/overlay-fruto-cacau.webp"
            alt=""
            aria-hidden="true"
            className="botanical-overlay overlay-seasonal-pod"
            decoding="async"
          />
        </div>

        <div className="accordion-list">
          {SEASONAL_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className={`accordion-item${isOpen ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="accordion-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`seasonal-panel-${item.id}`}
                  onClick={() => toggle(item.id)}
                >
                  <span className="accordion-title-group">
                    <span className="accordion-title">{item.title}</span>
                    <span className="accordion-meta">{item.availability}</span>
                  </span>
                  <ChevronDown
                    size={20}
                    strokeWidth={1.75}
                    className="accordion-chevron"
                    aria-hidden="true"
                  />
                </button>

                <div
                  id={`seasonal-panel-${item.id}`}
                  className="accordion-content-wrap"
                  aria-hidden={!isOpen}
                >
                  <div className="accordion-content-inner">
                    <div className={`accordion-body${item.image ? ' has-photo' : ''}`}>
                      <div className="accordion-text">
                        <p className="body-text">{item.description}</p>
                        <button
                          type="button"
                          className="text-link-action"
                          onClick={() => onAskAvailability(item.id)}
                          tabIndex={isOpen ? 0 : -1}
                        >
                          Consultar disponibilidade hoje
                        </button>
                      </div>
                      {item.image && (
                        <figure className="seasonal-figure">
                          <img
                            src={item.image.src}
                            alt={item.image.alt}
                            width={item.image.width}
                            height={item.image.height}
                            decoding="async"
                          />
                        </figure>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
