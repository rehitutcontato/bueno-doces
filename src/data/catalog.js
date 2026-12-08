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
    accent: '#821723',
    shortNote: 'Veludo vermelho e cream cheese',
    tagline: 'Massa úmida de cacau suave com camadas altas de cream cheese aveludado.',
    notes: 'Equilíbrio raro entre a leveza do creme gelado e o toque macio do veludo vermelho, finalizado com farelos frescos no topo.',
    defaultYaw: -0.34,
  },
  {
    id: 'brigadeiro',
    name: 'Brigadeiro',
    price: 15,
    modelUrl: '/models/bolo-brigadeiro.glb',
    accent: '#462214',
    shortNote: 'Cacau intenso e splits belgas',
    tagline: 'Bolo fofinho de chocolate escuro abraçado por brigadeiro cremoso de colher.',
    notes: 'Cozido no ponto brilhante que envolve cada garfada e coroado com flocos quadrados de chocolate nobre.',
    defaultYaw: -0.24,
  },
  {
    id: 'ninho-nutella',
    name: 'Ninho com Nutella',
    price: 15,
    modelUrl: '/models/bolo-ninho-nutella.glb',
    accent: '#6F4226',
    shortNote: 'Creme de Ninho e coração de avelã',
    tagline: 'Mousse aerado de Leite Ninho envolvendo uma camada generosa de Nutella pura.',
    notes: 'Intercalado com massa macia de cacau para entregar contraste perfeito entre o leite cremoso e a avelã intensa.',
    defaultYaw: -0.30,
  },
  {
    id: 'prestigio',
    name: 'Prestígio',
    price: 15,
    modelUrl: '/models/bolo-prestigio.glb',
    accent: '#593A27',
    shortNote: 'Chocolate úmido e beijinho de coco',
    tagline: 'Massa de chocolate bem molhadinha em camadas fartas de beijinho cremoso.',
    notes: 'Preparado com coco em flocos de verdade e finalizado com fios de chocolate meio amargo.',
    defaultYaw: -0.28,
  },
];

export const ORDER_COMBOS = [
  {
    id: 'dupla',
    label: 'Dupla campeã (R$ 30)',
    items: { 'red-velvet': 1, brigadeiro: 1, 'ninho-nutella': 0, prestigio: 0 },
  },
  {
    id: 'degustacao',
    label: 'Kit 4 sabores (R$ 60)',
    items: { 'red-velvet': 1, brigadeiro: 1, 'ninho-nutella': 1, prestigio: 1 },
  },
];

export const DISCOVERY_MOODS = [
  {
    id: 'ajuda',
    label: 'Não conheço ainda, quero ajuda',
    recommended: null,
    message:
      'Vim pelo site da Bueno Doces, ainda não conheço muita coisa. Poderia me ajudar a escolher os melhores sabores?',
  },
  {
    id: 'chocolate',
    label: 'Amo chocolate bem intenso',
    recommended: 'Brigadeiro',
    message:
      'Vim pelo site da Bueno Doces! Adoro chocolate intenso e fiquei com vontade de provar o Brigadeiro. O que você recomenda hoje?',
  },
  {
    id: 'leve',
    label: 'Prefiro algo leve e cremoso',
    recommended: 'Red Velvet',
    message:
      'Vim pelo site da Bueno Doces! Prefiro doces leves e cremosos, e o Red Velvet chamou muito minha atenção. Você tem disponível hoje?',
  },
  {
    id: 'avela',
    label: 'Quero o equilíbrio de leite e avelã',
    recommended: 'Ninho com Nutella',
    message:
      'Vim pelo site da Bueno Doces! Quero experimentar o Ninho com Nutella, pode me passar como funciona o pedido?',
  },
  {
    id: 'coco',
    label: 'Clássico com coco de verdade',
    recommended: 'Prestígio',
    message:
      'Vim pelo site da Bueno Doces! Sou fã de chocolate com coco e quero saber mais sobre o bolo de pote de Prestígio.',
  },
];

export const SEASONAL_ITEMS = [
  {
    id: 'cones-trufados',
    title: 'Cones Trufados',
    availability: 'Lotes semanais sob consulta',
    description:
      'Casquinha crocante banhada por dentro e por fora no chocolate nobre para manter a crocância, recheada até a pontinha nos sabores favoritos da casa.',
    image: null,
  },
  {
    id: 'morangos-trufados',
    title: 'Morangos Trufados',
    availability: 'Conforme safra e fornada do dia',
    description:
      'Morangos frescos selecionados um a um, envolvidos em casquinha cremosa de chocolate branco com toque crocante de frutas vermelhas.',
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
      'Massa macia recheada à mão com Ferrero Rocher, Ninho com Nutella, Kinder Bueno ou Brigadeiro. Médio 500g (R$ 99,90) e Grande 1kg (R$ 119,90).',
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
    availability: 'Cardápio rotativo da cozinha',
    description:
      'Pequenas produções sazonais feitas para datas especiais e fins de semana. Chame no WhatsApp para saber o que acabou de ficar pronto hoje.',
    image: null,
  },
];

export function buildWhatsAppUrl(message) {
  return `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
