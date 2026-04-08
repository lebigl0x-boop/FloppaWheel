export const PRESETS = [
  {
    id: 'solpump',
    name: 'Solpump',
    image: '/logo-favicon.png',
    description: 'Black Jack · Crash · Coin Flip',
    masterItems: ['Black Jack', 'Crash', 'Coin Flip'],
    subWheels: {
      'Black Jack': [
        { name: 'Nb Table',   items: ['1', '2', '3', '4', '5'] },
        { name: 'Assurance',  items: ['Oui', 'Non'] },
        { name: 'Size',       configKey: 'bj_size' },
      ],
      'Crash': [
        { name: 'Size',       configKey: 'crash_size' },
        { name: 'Sell Init',  items: ['x2', 'x3'] },
      ],
      'Coin Flip': [
        { name: 'Size',       configKey: 'cf_size' },
        { name: 'Signe',      items: ['Sol', 'Rocket'] },
        { name: 'Double',     items: ['Oui', 'Non'] },
      ],
    },
  },
]

export const DEFAULT_PRESET_CONFIG = {
  bj_size:    ['0.1', '0.2', '0.3'],
  crash_size: ['0.1', '0.5'],
  cf_size:    ['0.2', '0.5'],
}

export const CONFIG_META = {
  bj_size:    { label: 'BlackJack — Size' },
  crash_size: { label: 'Crash — Size' },
  cf_size:    { label: 'Coin Flip — Size' },
}
