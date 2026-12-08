export const BRAND = {
  name: 'Bueno Doces',
  city: "Santa Bárbara d'Oeste",
  state: 'SP',
  whatsappNumber: '5519998481556',
  whatsappDisplay: '(19) 99848-1556',
  instagramHandle: '@buenodoces___',
  instagramUrl: 'https://www.instagram.com/buenodoces___/',
  unitPrice: 15,
};

export const FLAVORS = [
  {
    id: 'red-velvet',
    name: 'Red Velvet',
    price: 15,
    modelUrl: '/models/bolo-red-velvet.glb',
    accent: '#7D1E28',
    tagline: 'Massa aveludada de cacau suave em camadas generosas de cream cheese.',
    notes: 'Equilíbrio exato entre a leveza do creme branco e o toque marcante do veludo vermelho.',
    defaultYaw: -0.42,
  },
  {
    id: 'brigadeiro',
    name: 'Brigadeiro',
    price: 15,
    modelUrl: '/models/bolo-brigadeiro.glb',
    accent: '#4A2618',
    tagline: 'Chocolate intenso intercalado com brigadeiro cremoso de colher e splits belgas.',
    notes: 'Feito no ponto brilhante que derrete na boca, finalizado com chocolate nobre no topo.',
    defaultYaw: -0.28,
  },
  {
    id: 'ninho-nutella',
    name: 'Ninho com Nutella',
    price: 15,
    modelUrl: '/models/bolo-ninho-nutella.glb',
    accent: '#6F4226',
    tagline: 'Creme aerado de Leite Ninho envolvendo um coração generoso de Nutella.',
    notes: 'Camadas macias de bolo de cacau unindo a doçura suave do leite com avelã verdadeira.',
    defaultYaw: -0.36,
  },
  {
    id: 'prestigio',
    name: 'Prestígio',
    price: 15,
    modelUrl: '/models/bolo-prestigio.glb',
    accent: '#593A27',
    tagline: 'Bolo úmido de chocolate escuro com beijinho cremoso de coco fresco.',
    notes: 'Coberto com flocos delicados de coco e fios de chocolate meio amargo.',
    defaultYaw: -0.32,
  },
];

export const SEASONAL_ITEMS = [
  {
    id: 'cones-trufados',
    title: 'Cones Trufados',
    availability: 'Produção em lotes da semana',
    description:
      'Casquinha crocante banhada por dentro e por fora no chocolate nobre, recheada até a ponta nos sabores favoritos da casa.',
    image: null,
  },
  {
    id: 'morangos-trufados',
    title: 'Morangos Trufados',
    availability: 'Conforme safra e fornada do dia',
    description:
      'Morangos frescos selecionados, envolvidos em chocolate branco cremoso com toque crocante de frutas vermelhas.',
    image: {
      src: '/images/morango-trufado-bueno-doces.webp',
      alt: 'Morangos trufados artesanais banhados em chocolate branco da Bueno Doces',
      width: 496,
      height: 525,
    },
  },
  {
    id: 'panetone-recheado',
    title: 'Panetone Caseiro Recheado',
    availability: 'Edição especial de Natal sob encomenda',
    description:
      'Recheios de Ferrero Rocher, Ninho com Nutella, Kinder Bueno ou Brigadeiro. Opções Médio 500g (R$ 99,90) e Grande 1kg (R$ 119,90).',
    image: {
      src: '/images/panetone-recheado-bueno-doces.webp',
      alt: 'Panetone caseiro recheado artesanal da Bueno Doces para encomendas de Natal',
      width: 666,
      height: 629,
    },
  },
  {
    id: 'novidades-semana',
    title: 'Sobremesas Especiais da Semana',
    availability: 'Cardápio rotativo',
    description:
      'Lotes limitados preparados conforme a estação e datas comemorativas. Consulte pelo WhatsApp o que acabou de sair da cozinha.',
    image: null,
  },
];

export function buildWhatsAppUrl(message) {
  return `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
