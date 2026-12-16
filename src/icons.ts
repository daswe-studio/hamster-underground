export type IconName =
  | 'seed'
  | 'berry'
  | 'basket'
  | 'hamster'
  | 'breed'
  | 'relic'
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter'
  | 'pause'
  | 'play'
  | 'speed'
  | 'sound_on'
  | 'sound_off'
  | 'ambience'
  | 'sfx'
  | 'home'
  | 'close'
  | 'zoom_in'
  | 'zoom_out'
  | 'zoom_reset'
  | 'select'
  | 'dig'
  | 'cancel'
  | 'build'
  | 'granary'
  | 'nest'
  | 'workshop'
  | 'craftshop'
  | 'garden'
  | 'lantern'
  | 'decor'
  | 'craft'
  | 'decor_mushroom_lamp'
  | 'decor_woven_rug'
  | 'decor_acorn_table'
  | 'decor_berry_plant'
  | 'decor_hamster_wheel'
  | 'pet'
  | 'feed'
  | 'sleep'
  | 'paw'
  | 'haul'
  | 'boost'
  | 'satiety'
  | 'mood'
  | 'sparkle_star'
  | 'music_note'
  | 'chevron_up'
  | 'relic_golden_seed'
  | 'relic_ancient_hearth'
  | 'relic_swift_gears'
  | 'relic_abundant_jar'
  | 'relic_starlight_lantern'
  | 'relic_hamster_crown'
  | 'relic_unknown'
  | 'plot_basic'
  | 'plot_fertile'
  | 'plot_mushroom'
  | 'plot_berry'
  | 'plot_sunflower'
  | 'reservoir'
  | 'sprinkler'
  | 'grow_lamp'
  | 'seed_cabinet'
  | 'compost_bin'
  | 'biome_mushroom'
  | 'biome_spring'
  | 'biome_roots'
  | 'biome_garden'
  | 'biome_crystal'
  | 'biome_ruins'
  | 'biome_sunlight'
  | 'crop_sunflower'
  | 'crop_carrot'
  | 'crop_strawberry'
  | 'crop_blueberry'
  | 'crop_wheat'
  | 'crop_mushroom'
  | 'crop_glow_mushroom'
  | 'crop_pumpkin'
  | 'crop_clover'
  | 'crop_rare_flower'
  | 'critter_firefly'
  | 'critter_butterfly'
  | 'critter_earthworm'
  | 'critter_snail'
  | 'critter_beetle'
  | 'critter_ladybug'
  | 'compendium'
  | 'water'
  | 'compost'
  | 'trophy'
  | 'upgrade'
  | 'kingdom'
  | 'menu_cottage'
  | 'menu_sprout'
  | 'menu_gear'
  | 'menu_book'
  | 'ui_click'
  | 'dynamic_bg'
  | 'motion_fx';

const STROKE = '#442412';

const ICON_PATHS: Record<IconName, string> = {
  seed: `
    <path d="M12 3.2C8.4 6.6 6.4 10.7 6.8 14.9C7.1 18.2 9.3 20.6 12 20.6C14.7 20.6 16.9 18.2 17.2 14.9C17.6 10.7 15.6 6.6 12 3.2Z" fill="#6f4729" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12 4.6C10.1 7.6 9.2 11.4 9.5 15.2C9.7 17.5 10.7 19.3 12 19.8C13.3 19.3 14.3 17.5 14.5 15.2C14.8 11.4 13.9 7.6 12 4.6Z" fill="#f6d68f"/>
    <path d="M12 6.8V18.4" stroke="#8c5b34" stroke-width="1.4" stroke-linecap="round"/>
    <ellipse cx="10.2" cy="11.2" rx="1" ry="2.2" fill="#fff7df" opacity="0.7"/>
  `,

  berry: `
    <path d="M12 7.2C8.3 7.2 5.6 9.8 6.2 13.6C6.8 17.4 9.4 20.6 12 20.6C14.6 20.6 17.2 17.4 17.8 13.6C18.4 9.8 15.7 7.2 12 7.2Z" fill="#eb5d6b" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M8.6 7.5C7.6 5.2 9.4 4.2 11.2 5.8L12 6.8L12.8 5.8C14.6 4.2 16.4 5.2 15.4 7.5C14.1 8.4 13 8.1 12 7.4C11 8.1 9.9 8.4 8.6 7.5Z" fill="#7fd173" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 6.2V3.6" stroke="${STROKE}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="9.6" cy="12" r="0.9" fill="#ffe2a6"/>
    <circle cx="14.2" cy="12.6" r="0.9" fill="#ffe2a6"/>
    <circle cx="11.8" cy="15.2" r="0.9" fill="#ffe2a6"/>
    <circle cx="10" cy="17.2" r="0.8" fill="#ffe2a6"/>
  `,

  basket: `
    <path d="M6.8 10.6C7.5 6.4 9.4 4.2 12 4.2C14.6 4.2 16.5 6.4 17.2 10.6" fill="none" stroke="#c88d48" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M6.8 10.6C7.5 6.4 9.4 4.2 12 4.2C14.6 4.2 16.5 6.4 17.2 10.6" fill="none" stroke="${STROKE}" stroke-width="1.2" stroke-linecap="round" opacity="0.55"/>
    <ellipse cx="12" cy="10.4" rx="6.6" ry="2.6" fill="#f7cf6a" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M4.6 10.8H19.4L17.9 18.4C17.6 19.6 16.5 20.4 15.2 20.4H8.8C7.5 20.4 6.4 19.6 6.1 18.4L4.6 10.8Z" fill="#d9944a" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M6.1 14.2H17.9M7.2 17.2H16.8M9.5 11V20M14.5 11V20" stroke="#7d4a22" stroke-width="1.3" stroke-linecap="round"/>
  `,

  hamster: `
    <circle cx="6.8" cy="7.4" r="3.1" fill="#e6a76c" stroke="${STROKE}" stroke-width="1.7"/>
    <circle cx="6.8" cy="7.4" r="1.4" fill="#f7b3bd"/>
    <circle cx="17.2" cy="7.4" r="3.1" fill="#e6a76c" stroke="${STROKE}" stroke-width="1.7"/>
    <circle cx="17.2" cy="7.4" r="1.4" fill="#f7b3bd"/>
    <path d="M4.5 13.6C4.5 8.8 7.6 6.2 12 6.2C16.4 6.2 19.5 8.8 19.5 13.6C19.5 17.6 16.7 20.2 12 20.2C7.3 20.2 4.5 17.6 4.5 13.6Z" fill="#f6c78d" stroke="${STROKE}" stroke-width="1.8"/>
    <path d="M7.2 14.5C7.2 12.6 9.3 11.4 12 11.4C14.7 11.4 16.8 12.6 16.8 14.5C16.8 17.6 14.8 19.4 12 19.4C9.2 19.4 7.2 17.6 7.2 14.5Z" fill="#fff6e3"/>
    <circle cx="9.2" cy="12" r="1.25" fill="${STROKE}"/>
    <circle cx="14.8" cy="12" r="1.25" fill="${STROKE}"/>
    <circle cx="8.8" cy="11.6" r="0.4" fill="#fff"/>
    <circle cx="14.4" cy="11.6" r="0.4" fill="#fff"/>
    <ellipse cx="7.4" cy="14.6" rx="1.6" ry="1.1" fill="#ff9bb2" opacity="0.8"/>
    <ellipse cx="16.6" cy="14.6" rx="1.6" ry="1.1" fill="#ff9bb2" opacity="0.8"/>
    <ellipse cx="12" cy="13.8" rx="1.2" ry="0.85" fill="#e8798a"/>
    <path d="M10.7 15.5C11.2 16.2 11.7 16 12 15.3C12.3 16 12.8 16.2 13.3 15.5" fill="none" stroke="${STROKE}" stroke-width="1.3" stroke-linecap="round"/>
  `,

  breed: `
    <path d="M12 19.6C12 19.6 4.6 15.1 4.6 9.7C4.6 7.2 6.5 5.3 8.9 5.3C10.4 5.3 11.4 6.1 12 7.1C12.6 6.1 13.6 5.3 15.1 5.3C17.5 5.3 19.4 7.2 19.4 9.7C19.4 15.1 12 19.6 12 19.6Z" fill="#ff89ad" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12 9.4V14.6M9.4 12H14.6" stroke="#fff7ea" stroke-width="2.1" stroke-linecap="round"/>
  `,

  relic: `
    <path d="M9.4 4.2H14.6L13.8 7.2H10.2L9.4 4.2Z" fill="#e0a958" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M8.6 8.2C6.4 9.2 5.4 11.4 6.4 13.3C7 14.4 7.8 14.8 8.3 14.8" fill="none" stroke="${STROKE}" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M15.4 8.2C17.6 9.2 18.6 11.4 17.6 13.3C17 14.4 16.2 14.8 15.7 14.8" fill="none" stroke="${STROKE}" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M10.2 7.2C7.8 8.8 7.2 12 7.8 15.3C8.3 18 9.6 19.8 12 19.8C14.4 19.8 15.7 18 16.2 15.3C16.8 12 16.2 8.8 13.8 7.2Z" fill="#c97b42" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M8.1 12.6H15.9M8.5 15.4H15.5" stroke="#ffd978" stroke-width="1.5" stroke-linecap="round"/>
  `,

  spring: `
    <circle cx="12" cy="7.2" r="3.4" fill="#ffb3cb" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="16.6" cy="10.6" r="3.4" fill="#ffb3cb" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="14.8" cy="16" r="3.4" fill="#ffb3cb" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="9.2" cy="16" r="3.4" fill="#ffb3cb" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="7.4" cy="10.6" r="3.4" fill="#ffb3cb" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="2.6" fill="#ffd966" stroke="${STROKE}" stroke-width="1.4"/>
  `,

  summer: `
    <circle cx="12" cy="12" r="4.8" fill="#ffd154" stroke="${STROKE}" stroke-width="1.8"/>
    <path d="M12 3.2V5.4M12 18.6V20.8M3.2 12H5.4M18.6 12H20.8M5.8 5.8L7.4 7.4M16.6 16.6L18.2 18.2M18.2 5.8L16.6 7.4M7.4 16.6L5.8 18.2" stroke="#ffdf7a" stroke-width="2.1" stroke-linecap="round"/>
  `,

  autumn: `
    <path d="M12 3.6L13.9 8.2L18.4 7.2L16.2 11.4L19.6 13.8L14.8 15.2L15.4 17.8L12 16.4L8.6 17.8L9.2 15.2L4.4 13.8L7.8 11.4L5.6 7.2L10.1 8.2L12 3.6Z" fill="#ef8343" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 9.4V20.4" stroke="${STROKE}" stroke-width="1.8" stroke-linecap="round"/>
  `,

  winter: `
    <path d="M12 3.4V20.6M4.6 7.7L19.4 16.3M19.4 7.7L4.6 16.3" stroke="#9ee0ff" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M9.8 5.4L12 7.2L14.2 5.4M9.8 18.6L12 16.8L14.2 18.6M5.4 10.2L7.8 9.6L7.4 7.2M18.6 13.8L16.2 14.4L16.6 16.8M18.6 10.2L16.2 9.6L16.6 7.2M5.4 13.8L7.8 14.4L7.4 16.8" fill="none" stroke="#d8f4ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="12" cy="12" r="2.2" fill="#e8f9ff" stroke="#5ea8d6" stroke-width="1.2"/>
  `,

  pause: `
    <rect x="6.5" y="5" width="4" height="14" rx="1.8" fill="#ffe8b0" stroke="${STROKE}" stroke-width="1.6"/>
    <rect x="13.5" y="5" width="4" height="14" rx="1.8" fill="#ffe8b0" stroke="${STROKE}" stroke-width="1.6"/>
  `,

  play: `
    <path d="M7.5 5.4L18.4 12L7.5 18.6V5.4Z" fill="#9ee585" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
  `,

  speed: `
    <path d="M4.6 6.4L11.8 12L4.6 17.6V6.4Z" fill="#ffd978" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12.2 6.4L19.4 12L12.2 17.6V6.4Z" fill="#f7be4d" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
  `,

  sound_on: `
    <path d="M4.5 9.5H8L13 5.5V18.5L8 14.5H4.5C3.9 14.5 3.5 14.1 3.5 13.5V10.5C3.5 9.9 3.9 9.5 4.5 9.5Z" fill="#f5c97a" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M16 9.2C17.2 10.4 17.2 13.6 16 14.8M18.6 7C21 9.6 21 14.4 18.6 17" fill="none" stroke="#ffe7ad" stroke-width="2" stroke-linecap="round"/>
  `,

  sound_off: `
    <path d="M4.5 9.5H8L13 5.5V18.5L8 14.5H4.5C3.9 14.5 3.5 14.1 3.5 13.5V10.5C3.5 9.9 3.9 9.5 4.5 9.5Z" fill="#b89878" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M16.2 9.4L20.4 14.6M20.4 9.4L16.2 14.6" stroke="#f07e6e" stroke-width="2.2" stroke-linecap="round"/>
  `,

  ambience: `
    <path d="M12 4C12 4 6.8 10.2 6.8 14.2C6.8 17.2 9.1 19.6 12 19.6C14.9 19.6 17.2 17.2 17.2 14.2C17.2 10.2 12 4 12 4Z" fill="#8bd3f5" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M9.8 14.4C9.8 15.8 10.8 16.9 12.1 17.1" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
  `,

  sfx: `
    <path d="M12 3.8L13.9 9.2L19.4 11.1L13.9 13L12 18.4L10.1 13L4.6 11.1L10.1 9.2L12 3.8Z" fill="#ffe175" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="18.2" cy="5.8" r="1.4" fill="#fff3c4"/>
  `,

  home: `
    <path d="M4.2 11.4L12 4.6L19.8 11.4" fill="none" stroke="#f5b864" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6.4 10.4V19H17.6V10.4L12 5.6L6.4 10.4Z" fill="#e6b06b" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M10.2 19V14.2C10.2 13.2 11 12.4 12 12.4C13 12.4 13.8 13.2 13.8 14.2V19" fill="#6b3e21" stroke="${STROKE}" stroke-width="1.5"/>
  `,

  close: `
    <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
  `,

  zoom_in: `
    <path d="M12 6V18M6 12H18" stroke="#fff3d1" stroke-width="2.5" stroke-linecap="round"/>
  `,

  zoom_out: `
    <path d="M6 12H18" stroke="#fff3d1" stroke-width="2.5" stroke-linecap="round"/>
  `,

  zoom_reset: `
    <circle cx="12" cy="12" r="5.6" fill="none" stroke="#ffd87d" stroke-width="2"/>
    <circle cx="12" cy="12" r="2" fill="#ffd87d"/>
    <path d="M12 3.5V6.2M12 17.8V20.5M3.5 12H6.2M17.8 12H20.5" stroke="#fff3d1" stroke-width="2" stroke-linecap="round"/>
  `,

  select: `
    <circle cx="10.6" cy="10.6" r="5.8" fill="#d9eef7" fill-opacity="0.32" stroke="#ffe19c" stroke-width="2.2"/>
    <path d="M15.1 15.1L19.6 19.6" stroke="#f0ad52" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M8.4 8.6C9 7.8 10 7.4 11 7.6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
  `,

  dig: `
    <path d="M6.2 18.2L14.4 10" stroke="#c78446" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M10.4 5.8C13.6 5.2 17 6.8 18.8 10.2C18.9 10.5 18.6 10.9 18.2 10.8L14.8 9.8L13.8 13.2C13.7 13.6 13.2 13.8 12.9 13.5C10.9 11.4 9.8 8.8 10.4 5.8Z" fill="#d6dce2" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M6.2 18.2L14.4 10" stroke="${STROKE}" stroke-width="1" stroke-linecap="round" opacity="0.45"/>
  `,

  cancel: `
    <circle cx="12" cy="12" r="7.8" fill="#e86f5e" fill-opacity="0.28" stroke="#f28b79" stroke-width="2"/>
    <path d="M8.8 8.8L15.2 15.2M15.2 8.8L8.8 15.2" stroke="#ffd8cf" stroke-width="2.3" stroke-linecap="round"/>
  `,

  build: `
    <path d="M4.2 12L12 5.2L19.8 12" fill="none" stroke="#ffd87d" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="6.6" y="11.2" width="10.8" height="8" rx="1.8" fill="#d9934c" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M12 11.2V19.2M6.6 15.2H17.4" stroke="#7d4a22" stroke-width="1.4"/>
  `,

  granary: `
    <path d="M5 10.6C5 7.4 8.1 5 12 5C15.9 5 19 7.4 19 10.6Z" fill="#f7cb66" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <rect x="5.4" y="10.4" width="13.2" height="9.2" rx="2.2" fill="#d99248" stroke="${STROKE}" stroke-width="1.8"/>
    <path d="M5.8 13.6H18.2M5.8 16.6H18.2M9.8 10.6V19.4M14.2 10.6V19.4" stroke="#7a4720" stroke-width="1.3"/>
  `,

  nest: `
    <path d="M4.5 12.6C4.5 16.8 7.8 19.6 12 19.6C16.2 19.6 19.5 16.8 19.5 12.6C17.4 13.8 14.8 14.2 12 14.2C9.2 14.2 6.6 13.8 4.5 12.6Z" fill="#d99e4e" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="12" cy="11.6" rx="5.8" ry="3.2" fill="#ffbfa8" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M8.8 10.8C10.5 9.8 13.5 9.8 15.2 10.8" fill="none" stroke="#fff3e3" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M7 15.8L9.6 17M14.4 17L17 15.8" stroke="#7c4c1e" stroke-width="1.3" stroke-linecap="round"/>
  `,

  workshop: `
    <circle cx="12" cy="12" r="4.6" fill="#e5b357" stroke="${STROKE}" stroke-width="1.8"/>
    <circle cx="12" cy="12" r="1.8" fill="#59351c"/>
    <path d="M12 4.2V6.4M12 17.6V19.8M4.2 12H6.4M17.6 12H19.8M6.5 6.5L8.1 8.1M15.9 15.9L17.5 17.5M17.5 6.5L15.9 8.1M8.1 15.9L6.5 17.5" stroke="#f7cf73" stroke-width="2.4" stroke-linecap="round"/>
  `,

  craftshop: `
    <rect x="4.5" y="10.4" width="15" height="3.2" rx="1.2" fill="#e3a65d" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M6.4 13.6V19.4M17.6 13.6V19.4M6.4 16.8H17.6" stroke="#b87639" stroke-width="2" stroke-linecap="round"/>
    <circle cx="8.8" cy="7.6" r="2.5" fill="#ff9bb2" stroke="${STROKE}" stroke-width="1.5"/>
    <path d="M7.4 7.6H10.2" stroke="#fff3e3" stroke-width="1.1" stroke-linecap="round"/>
    <path d="M13.6 10.2L16.4 6.6" stroke="#c78446" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="14.2" y="4.2" width="4.6" height="2.8" rx="1.1" transform="rotate(35 16.5 5.6)" fill="#f7cf73" stroke="${STROKE}" stroke-width="1.4"/>
  `,

  garden: `
    <path d="M4.6 13.4H19.4L18.2 19.6H5.8L4.6 13.4Z" fill="#c98647" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <rect x="4" y="12.2" width="16" height="2.6" rx="1.1" fill="#df9e58" stroke="${STROKE}" stroke-width="1.5"/>
    <path d="M6.2 16.6H17.8M9.8 14.8V19.4M14.2 14.8V19.4" stroke="#7d4a22" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M12 12.2V7.2" stroke="#4f7c3c" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M12 9.8C10.2 6.8 6.8 6.4 6.4 9.2C6.2 11 9.2 12 12 11.2Z" fill="#7fc96d" stroke="${STROKE}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M12 9.4C13.8 6.4 17.2 6.2 17.6 9C17.8 10.8 14.8 11.8 12 11Z" fill="#92d97b" stroke="${STROKE}" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="12" cy="5.8" r="2.2" fill="#a8e887" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="15.8" cy="10.4" r="1.35" fill="#eb5d6b" stroke="${STROKE}" stroke-width="0.9"/>
    <circle cx="8.4" cy="10.6" r="1.2" fill="#fff6d6" stroke="${STROKE}" stroke-width="0.9"/>
  `,

  decor: `
    <path d="M5.4 11.4C5.4 7.4 8.3 4.8 12 4.8C15.7 4.8 18.6 7.4 18.6 11.4Z" fill="#f7c86b" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <rect x="10.1" y="11.4" width="3.8" height="4.8" rx="1.2" fill="#fff4db" stroke="${STROKE}" stroke-width="1.5"/>
    <ellipse cx="12" cy="17.8" rx="5.2" ry="2.2" fill="#d99248" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M18.6 4.4L19.2 6L20.8 6.6L19.2 7.2L18.6 8.8L18 7.2L16.4 6.6L18 6L18.6 4.4Z" fill="#fff4b0"/>
  `,

  craft: `
    <path d="M6.5 17.5L13.8 10.2" stroke="#c78446" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="11.8" y="4.6" width="6.8" height="4" rx="1.4" transform="rotate(42 15.2 6.6)" fill="#f7cf73" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M18.5 13.4L19.2 15.2L21 15.9L19.2 16.6L18.5 18.4L17.8 16.6L16 15.9L17.8 15.2L18.5 13.4Z" fill="#fff2a6"/>
  `,

  decor_mushroom_lamp: `
    <path d="M5.2 12.2C5.2 7.6 8.2 4.6 12 4.6C15.8 4.6 18.8 7.6 18.8 12.2Z" fill="#f7be65" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="9.2" cy="8.4" r="1.2" fill="#fff5d6"/>
    <circle cx="14.4" cy="7.8" r="1" fill="#fff5d6"/>
    <circle cx="15.8" cy="10.4" r="0.85" fill="#fff5d6"/>
    <path d="M7.2 12.2H16.8L15.4 13.6H8.6Z" fill="#fff3b8"/>
    <rect x="9.8" y="12.2" width="4.4" height="4.8" rx="1.4" fill="#fff5de" stroke="${STROKE}" stroke-width="1.6"/>
    <ellipse cx="12" cy="18.2" rx="5.4" ry="2.2" fill="#c9833d" stroke="${STROKE}" stroke-width="1.6"/>
  `,

  decor_woven_rug: `
    <ellipse cx="12" cy="12" rx="8.8" ry="5.8" fill="#e69560" stroke="${STROKE}" stroke-width="1.7"/>
    <ellipse cx="12" cy="12" rx="6.4" ry="4" fill="#f5d47f" stroke="${STROKE}" stroke-width="1.2"/>
    <ellipse cx="12" cy="12" rx="4" ry="2.3" fill="#9bc780" stroke="${STROKE}" stroke-width="1.1"/>
    <ellipse cx="12" cy="12" rx="1.8" ry="1" fill="#fff4dc"/>
    <path d="M3.2 10.6L2.1 10.2M3.2 13.4L2.1 13.8M20.8 10.6L21.9 10.2M20.8 13.4L21.9 13.8" stroke="#f7e3b7" stroke-width="1.4" stroke-linecap="round"/>
  `,

  decor_acorn_table: `
    <path d="M7.2 14.2V19M12 14.8V19.6M16.8 14.2V19" stroke="#a66832" stroke-width="2.1" stroke-linecap="round"/>
    <ellipse cx="12" cy="12.2" rx="8.2" ry="4" fill="#e3a458" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M4.6 13.1C6.2 15.2 9 16 12 16C15 16 17.8 15.2 19.4 13.1" fill="none" stroke="#854e23" stroke-width="2.1" stroke-linecap="round"/>
    <circle cx="12" cy="10.2" r="2" fill="#fff4de" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="8.6" cy="11.4" r="1.1" fill="#ffe7c2" stroke="${STROKE}" stroke-width="1.1"/>
    <circle cx="15.4" cy="11.4" r="1.1" fill="#ffe7c2" stroke="${STROKE}" stroke-width="1.1"/>
  `,

  decor_berry_plant: `
    <path d="M7.4 13.4H16.6L15.4 19.6H8.6L7.4 13.4Z" fill="#d47644" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <rect x="6.5" y="11.8" width="11" height="2.4" rx="1" fill="#e68a55" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="9.2" cy="9.2" r="3" fill="#6ebd63" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="14.8" cy="9.2" r="3" fill="#6ebd63" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="12" cy="7.2" r="3.2" fill="#82d474" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="9.6" cy="8.8" r="1.2" fill="#eb5463"/>
    <circle cx="13.8" cy="7.8" r="1.2" fill="#eb5463"/>
    <circle cx="12.2" cy="10.2" r="1.1" fill="#eb5463"/>
  `,

  decor_hamster_wheel: `
    <circle cx="12" cy="10.8" r="6.4" fill="#f2c478" stroke="${STROKE}" stroke-width="1.8"/>
    <circle cx="12" cy="10.8" r="3.6" fill="#fff2d6" stroke="${STROKE}" stroke-width="1.4"/>
    <path d="M12 4.6V7.2M12 14.4V17M5.8 10.8H8.4M15.6 10.8H18.2" stroke="#b87837" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M7.2 19.4L12 11.4L16.8 19.4M6 19.4H18" fill="none" stroke="#c78342" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="12" cy="10.8" r="1.3" fill="#ffe17d" stroke="${STROKE}" stroke-width="1.2"/>
  `,

  lantern: `
    <path d="M9.2 6.2H14.8M12 3.8V6.2" stroke="#f0be67" stroke-width="2" stroke-linecap="round"/>
    <rect x="7.4" y="6.8" width="9.2" height="10.4" rx="4.2" fill="#ffe07d" stroke="${STROKE}" stroke-width="1.8"/>
    <ellipse cx="12" cy="12" rx="2.3" ry="3.2" fill="#fff9db"/>
    <path d="M9.6 17.6H14.4M12 17.6V20.2" stroke="#d98e3b" stroke-width="2" stroke-linecap="round"/>
  `,

  pet: `
    <path d="M12 19.6C12 19.6 5.2 15.2 5.2 10C5.2 7.5 7 5.7 9.2 5.7C10.6 5.7 11.5 6.5 12 7.4C12.5 6.5 13.4 5.7 14.8 5.7C17 5.7 18.8 7.5 18.8 10C18.8 15.2 12 19.6 12 19.6Z" fill="#ff96b8" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M8.2 9.4C8.4 8.2 9.3 7.6 10.2 7.6" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
  `,

  feed: `
    <path d="M11 4.2C7.8 7.2 6.2 10.8 6.6 14.6C6.9 17.4 8.8 19.4 11 19.4C13.2 19.4 15.1 17.4 15.4 14.6C15.8 10.8 14.2 7.2 11 4.2Z" fill="#f7cf6a" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M11 6.8V17.4" stroke="#8a5a2c" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M17.8 5.4L18.6 7.6L20.8 8.4L18.6 9.2L17.8 11.4L17 9.2L14.8 8.4L17 7.6L17.8 5.4Z" fill="#fff2a6"/>
  `,

  sleep: `
    <path d="M15.8 15.4C13.1 15.4 10.9 13.2 10.9 10.5C10.9 8.7 11.9 7.1 13.4 6.2C12.8 6 12.1 5.9 11.4 5.9C8.2 5.9 5.6 8.5 5.6 11.7C5.6 14.9 8.2 17.5 11.4 17.5C13.8 17.5 15.8 16.1 16.7 14.2C16.4 15 16.1 15.4 15.8 15.4Z" fill="#ffe58f" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M15.4 5.4H18.6L15.4 8.6H18.6" fill="none" stroke="#c9e8ff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  paw: `
    <circle cx="8.2" cy="9" r="1.8" fill="#f6c78d" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="12" cy="7.4" r="1.8" fill="#f6c78d" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="15.8" cy="9" r="1.8" fill="#f6c78d" stroke="${STROKE}" stroke-width="1.3"/>
    <path d="M7.6 14.4C7.6 12.4 9.6 11 12 11C14.4 11 16.4 12.4 16.4 14.4C16.4 16.4 14.9 17.6 12 17.6C9.1 17.6 7.6 16.4 7.6 14.4Z" fill="#ffadbe" stroke="${STROKE}" stroke-width="1.5"/>
  `,

  haul: `
    <path d="M6.4 11.6C6.4 8.6 8.8 6.4 12 6.4C15.2 6.4 17.6 8.6 17.6 11.6C17.6 15.6 15.2 19 12 19C8.8 19 6.4 15.6 6.4 11.6Z" fill="#d9944c" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M6 10.6C7.6 8.2 9.6 7 12 7C14.4 7 16.4 8.2 18 10.6Z" fill="#8f552b" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 7V4.4" stroke="${STROKE}" stroke-width="1.8" stroke-linecap="round"/>
  `,

  boost: `
    <path d="M13.4 3.8L6.8 13H11.6L10.6 20.2L17.2 11H12.4L13.4 3.8Z" fill="#ffe169" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
  `,

  satiety: `
    <path d="M12 4.6C9.1 7.4 7.6 10.6 7.9 14C8.2 16.8 9.9 18.8 12 18.8C14.1 18.8 15.8 16.8 16.1 14C16.4 10.6 14.9 7.4 12 4.6Z" fill="#f7c85c" stroke="${STROKE}" stroke-width="1.6"/>
  `,

  mood: `
    <path d="M12 18.6C12 18.6 5.6 14.6 5.6 9.8C5.6 7.6 7.3 6 9.4 6C10.6 6 11.5 6.7 12 7.5C12.5 6.7 13.4 6 14.6 6C16.7 6 18.4 7.6 18.4 9.8C18.4 14.6 12 18.6 12 18.6Z" fill="#ff94b8" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
  `,

  sparkle_star: `
    <path d="M12 3.4L14.5 8.8L20.4 9.5L16 13.6L17.2 19.4L12 16.5L6.8 19.4L8 13.6L3.6 9.5L9.5 8.8L12 3.4Z" fill="#fff2b2" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
  `,

  music_note: `
    <path d="M10 17.5V7.2L18 5.5V15.5" fill="none" stroke="#ffe196" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="8" cy="17.5" r="2.4" fill="#f7be4d" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="16" cy="15.5" r="2.4" fill="#f7be4d" stroke="${STROKE}" stroke-width="1.5"/>
  `,

  chevron_up: `
    <path d="M7 14.5L12 9.5L17 14.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  relic_golden_seed: `
    <path d="M12 3.2C8.4 6.6 6.4 10.7 6.8 14.9C7.1 18.2 9.3 20.6 12 20.6C14.7 20.6 16.9 18.2 17.2 14.9C17.6 10.7 15.6 6.6 12 3.2Z" fill="#ffd954" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12 5.4V18.8" stroke="#b37218" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M18.4 4.8L19.1 6.6L20.9 7.3L19.1 8L18.4 9.8L17.7 8L15.9 7.3L17.7 6.6L18.4 4.8Z" fill="#fff6c4"/>
  `,

  relic_ancient_hearth: `
    <path d="M12 4.4C14.8 7.2 15.8 10 14.4 12.6C13.7 13.8 12.8 14.2 12 14.2C10.1 14.2 8.8 12.6 9.4 10.2C9.8 8.6 10.6 6.8 12 4.4Z" fill="#ff9442" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 8.2C13 9.6 13.2 11.2 12 12.4C10.9 11.6 11 9.8 12 8.2Z" fill="#ffe680"/>
    <path d="M6.4 14.6H17.6L16.2 19.2H7.8L6.4 14.6Z" fill="#a87042" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
  `,

  relic_swift_gears: `
    <circle cx="9.6" cy="13.6" r="4" fill="#f0bd59" stroke="${STROKE}" stroke-width="1.7"/>
    <circle cx="9.6" cy="13.6" r="1.5" fill="#5e371b"/>
    <circle cx="16.2" cy="8.4" r="3.1" fill="#ffe082" stroke="${STROKE}" stroke-width="1.6"/>
    <circle cx="16.2" cy="8.4" r="1.1" fill="#5e371b"/>
  `,

  relic_abundant_jar: `
    <path d="M9.4 4.2H14.6L13.8 7.2H10.2L9.4 4.2Z" fill="#ffe082" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M10.2 7.2C7.6 8.8 7 12.2 7.6 15.5C8.1 18.2 9.5 19.8 12 19.8C14.5 19.8 15.9 18.2 16.4 15.5C17 12.2 16.4 8.8 13.8 7.2Z" fill="#d98643" stroke="${STROKE}" stroke-width="1.8"/>
    <path d="M8.3 12.4H15.7M8.8 15.4H15.2" stroke="#ffe58f" stroke-width="1.6" stroke-linecap="round"/>
  `,

  relic_starlight_lantern: `
    <path d="M9.2 6H14.8M12 3.6V6" stroke="#ffe196" stroke-width="1.9" stroke-linecap="round"/>
    <rect x="7.4" y="6.6" width="9.2" height="10.8" rx="4.2" fill="#99e2ff" stroke="${STROKE}" stroke-width="1.8"/>
    <path d="M12 9L12.8 11.2L15 12L12.8 12.8L12 15L11.2 12.8L9 12L11.2 11.2L12 9Z" fill="#fffbe0"/>
    <path d="M9.6 17.8H14.4M12 17.8V20.2" stroke="#d99442" stroke-width="1.9" stroke-linecap="round"/>
  `,

  relic_hamster_crown: `
    <path d="M4.6 17.6L6 8.6L10 12.2L12 6.8L14 12.2L18 8.6L19.4 17.6H4.6Z" fill="#ffd659" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="12" cy="14.4" r="1.4" fill="#eb5d6b"/>
    <circle cx="8.2" cy="14.8" r="1" fill="#7fd173"/>
    <circle cx="15.8" cy="14.8" r="1" fill="#8bd3f5"/>
  `,

  relic_unknown: `
    <circle cx="12" cy="12" r="8" fill="#593a24" stroke="#9e734c" stroke-width="1.8" stroke-dasharray="3 2.2"/>
    <path d="M9.8 9.6C9.8 8.3 10.8 7.5 12 7.5C13.3 7.5 14.2 8.3 14.2 9.4C14.2 10.4 13.5 11 12.6 11.5C12.1 11.8 11.9 12.2 11.9 13" fill="none" stroke="#e3caa4" stroke-width="2" stroke-linecap="round"/>
    <circle cx="12" cy="15.8" r="1.15" fill="#e3caa4"/>
  `,

  plot_basic: `
    <rect x="4" y="10" width="16" height="9" rx="2" fill="#c78346" stroke="${STROKE}" stroke-width="1.7"/>
    <rect x="6" y="11.5" width="12" height="5.2" rx="1" fill="#82502c"/>
    <path d="M12 12V7M12 8.6C10.2 6.8 8.2 7 7.8 8.6C9.6 9.6 11.2 9.4 12 8.6ZM12 8.6C13.8 6.8 15.8 7 16.2 8.6C14.4 9.6 12.8 9.4 12 8.6Z" fill="#8be07b" stroke="${STROKE}" stroke-width="1.4" stroke-linejoin="round"/>
  `,

  plot_fertile: `
    <rect x="4" y="10" width="16" height="9" rx="2" fill="#7a4c2a" stroke="${STROKE}" stroke-width="1.7"/>
    <rect x="6" y="11.5" width="12" height="5.2" rx="1" fill="#4f2e18"/>
    <path d="M12 12V6M12 8.4C9.8 6.2 7.4 6.6 7.2 8.6C9.2 9.8 11 9.4 12 8.4ZM12 8.4C14.2 6.2 16.6 6.6 16.8 8.6C14.8 9.8 13 9.4 12 8.4Z" fill="#72d665" stroke="${STROKE}" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="17.4" cy="5.6" r="1.4" fill="#ffe278"/>
  `,

  plot_mushroom: `
    <rect x="4" y="13" width="16" height="6.2" rx="2" fill="#7d5936" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M7.6 13.4C7.6 9.2 10 7 12.4 7C14.8 7 17.2 9.2 17.2 13.4Z" fill="#e0894a" stroke="${STROKE}" stroke-width="1.6"/>
    <circle cx="10.4" cy="10.2" r="1.1" fill="#fff2d4"/>
    <circle cx="14.2" cy="10.8" r="1" fill="#fff2d4"/>
    <path d="M6.4 13.8C6.4 11.4 7.8 10 9.4 10C10.8 10 11.8 11.2 11.8 13.8Z" fill="#7ef2d4" stroke="${STROKE}" stroke-width="1.3"/>
  `,

  plot_berry: `
    <rect x="4.4" y="11.6" width="15.2" height="7.6" rx="1.8" fill="#b8743d" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M7 11.6V6.2M12 11.6V5.6M17 11.6V6.2M6 8.2H18" stroke="#d9a164" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="9" cy="10" r="2.2" fill="#eb5d6b" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="14.8" cy="9.6" r="2.2" fill="#5e87e8" stroke="${STROKE}" stroke-width="1.3"/>
  `,

  plot_sunflower: `
    <circle cx="12" cy="13.5" r="7.2" fill="#d99a48" stroke="${STROKE}" stroke-width="1.7"/>
    <circle cx="12" cy="13.5" r="5" fill="#9c6334"/>
    <circle cx="12" cy="9.2" r="3.8" fill="#ffd447" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="12" cy="9.2" r="1.8" fill="#633a1e"/>
  `,

  reservoir: `
    <ellipse cx="12" cy="13.2" rx="8.2" ry="5.6" fill="#9e8f82" stroke="${STROKE}" stroke-width="1.7"/>
    <ellipse cx="12" cy="12.6" rx="6.2" ry="3.8" fill="#6dd6f5" stroke="#3b7fa1" stroke-width="1.3"/>
    <path d="M9.4 12.2C10.8 11.4 13.2 11.4 14.6 12.2" fill="none" stroke="#e6fbff" stroke-width="1.4" stroke-linecap="round"/>
  `,

  sprinkler: `
    <path d="M12 10V19.6M12 14.5L7.6 19.4M12 14.5L16.4 19.4" stroke="#c98e46" stroke-width="2" stroke-linecap="round"/>
    <path d="M7.6 9.8H16.4" stroke="#e8b85a" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="12" cy="9.8" r="2" fill="#ffd978" stroke="${STROKE}" stroke-width="1.4"/>
    <path d="M6.2 7.2L4.6 5.6M17.8 7.2L19.4 5.6M12 6.2V4" stroke="#80dcff" stroke-width="1.8" stroke-linecap="round"/>
  `,

  grow_lamp: `
    <path d="M6.4 19.2V10.6C6.4 7 8.9 4.6 12 4.6C15.1 4.6 17.6 7 17.6 10.6V19.2" fill="none" stroke="#c78346" stroke-width="2.1" stroke-linecap="round"/>
    <ellipse cx="12" cy="19.2" rx="6.6" ry="1.8" fill="#9c6334" stroke="${STROKE}" stroke-width="1.4"/>
    <circle cx="12" cy="10.6" r="3.4" fill="#ffe278" stroke="${STROKE}" stroke-width="1.5"/>
    <path d="M12 4.6V7.2" stroke="${STROKE}" stroke-width="1.5"/>
  `,

  seed_cabinet: `
    <rect x="4.8" y="6.8" width="14.4" height="12.6" rx="2" fill="#c78346" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M4.8 11H19.2M4.8 15.2H19.2M9.6 6.8V19.4M14.4 6.8V19.4" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="7.2" cy="8.9" r="0.8" fill="#ffe28a"/>
    <circle cx="12" cy="8.9" r="0.8" fill="#ffe28a"/>
    <circle cx="16.8" cy="8.9" r="0.8" fill="#ffe28a"/>
  `,

  compost_bin: `
    <rect x="5" y="9.2" width="14" height="10.2" rx="1.8" fill="#a86d3b" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M5 12.6H19M5 16H19" stroke="${STROKE}" stroke-width="1.3"/>
    <path d="M4.6 8.4L18.4 5.4" stroke="#c7884a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M11 8.8C12 6.8 14.2 6.8 15 8.4C13.8 9.2 12.2 9.4 11 8.8Z" fill="#7fd173" stroke="${STROKE}" stroke-width="1.2"/>
  `,

  biome_mushroom: `
    <path d="M6 13C6 8.4 8.6 5.6 12 5.6C15.4 5.6 18 8.4 18 13Z" fill="#78e8c8" stroke="${STROKE}" stroke-width="1.7"/>
    <rect x="9.8" y="13" width="4.4" height="6.2" rx="1.4" fill="#fff2d6" stroke="${STROKE}" stroke-width="1.6"/>
    <circle cx="9.6" cy="9.4" r="1.2" fill="#e8fff8"/>
    <circle cx="14.2" cy="10.2" r="1" fill="#e8fff8"/>
  `,

  biome_spring: `
    <path d="M12 3.8C12 3.8 6.2 10.6 6.2 14.6C6.2 17.8 8.8 20.2 12 20.2C15.2 20.2 17.8 17.8 17.8 14.6C17.8 10.6 12 3.8 12 3.8Z" fill="#6cd6f7" stroke="${STROKE}" stroke-width="1.8"/>
    <path d="M9.6 14.8C9.6 16.4 10.8 17.4 12.4 17.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
  `,

  biome_roots: `
    <path d="M12 4.2V11.4M12 11.4L6.4 18.8M12 11.4L17.6 18.8M12 11.4L11.8 19.6M9.6 14.6L5.2 15.6M14.4 14.6L18.8 15.6" fill="none" stroke="#b8763e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="16.4" cy="12" r="2.2" fill="#d99a4e" stroke="${STROKE}" stroke-width="1.4"/>
  `,

  biome_garden: `
    <circle cx="12" cy="11.2" r="2.4" fill="#ffe166" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="12" cy="7.2" r="2.3" fill="#ff9bb8" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="15.8" cy="10.4" r="2.3" fill="#ff9bb8" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="8.2" cy="10.4" r="2.3" fill="#ff9bb8" stroke="${STROKE}" stroke-width="1.3"/>
    <path d="M12 13.6V19.6M12 17C9.6 15.6 7.4 16 7 17.8C9.2 18.8 11 18.4 12 17ZM12 17C14.4 15.6 16.6 16 17 17.8C14.8 18.8 13 18.4 12 17Z" fill="#7fd173" stroke="${STROKE}" stroke-width="1.4"/>
  `,

  biome_crystal: `
    <polygon points="12,3.4 16,9.2 14.4,19.4 9.6,19.4 8,9.2" fill="#a8d8ff" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <polygon points="6.6,9.8 9.2,13 8.4,19.4 5.2,19.4 4.6,13.6" fill="#d19eff" stroke="${STROKE}" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="17.4,10.6 19.6,14 18.8,19.4 15.6,19.4 15,13.6" fill="#ffa3c8" stroke="${STROKE}" stroke-width="1.5" stroke-linejoin="round"/>
  `,

  biome_ruins: `
    <rect x="6.4" y="6.8" width="11.2" height="2.8" rx="1" fill="#d6c5a3" stroke="${STROKE}" stroke-width="1.5"/>
    <rect x="8" y="9.6" width="8" height="8.2" fill="#c2ae89" stroke="${STROKE}" stroke-width="1.5"/>
    <rect x="5.8" y="17.6" width="12.4" height="2.6" rx="1" fill="#d6c5a3" stroke="${STROKE}" stroke-width="1.5"/>
    <path d="M10.4 11.4V16.2M13.6 11.4V16.2" stroke="#7d6b4e" stroke-width="1.4" stroke-linecap="round"/>
  `,

  biome_sunlight: `
    <polygon points="6.4,3.4 14.6,3.4 19.6,20.4 4.4,20.4" fill="#ffe478" fill-opacity="0.45" stroke="#ffcf4d" stroke-width="1.4"/>
    <circle cx="10.5" cy="7.5" r="2.8" fill="#fff2a6" stroke="${STROKE}" stroke-width="1.4"/>
    <circle cx="14.2" cy="14" r="1.2" fill="#fff9d6"/>
    <circle cx="9.6" cy="16.2" r="1" fill="#fff9d6"/>
  `,

  crop_sunflower: `
    <circle cx="12" cy="11" r="6.8" fill="#ffd23f" stroke="${STROKE}" stroke-width="1.6"/>
    <circle cx="12" cy="11" r="3.4" fill="#6b3e1e" stroke="${STROKE}" stroke-width="1.4"/>
    <path d="M12 17.8V21M12 19.4C10.2 18.2 8.4 18.6 8 20" stroke="#6cc45e" stroke-width="1.8" stroke-linecap="round"/>
  `,

  crop_carrot: `
    <path d="M14.8 7.8C16.2 9.2 16.4 11.4 14.4 13.8L8.4 19.4C7.6 20 6.6 19.2 7.2 18.2L11.4 11C12.2 9.4 13.4 8 14.8 7.8Z" fill="#f58b38" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M14.8 7.8L16.4 4.4M14.8 7.8L19.2 6.4M14.8 7.8L13.8 4.6" stroke="#75cf65" stroke-width="1.9" stroke-linecap="round"/>
  `,

  crop_strawberry: `
    <path d="M12 7.4C8.4 7.4 6 9.8 6.6 13.6C7.2 17.2 9.6 20.2 12 20.2C14.4 20.2 16.8 17.2 17.4 13.6C18 9.8 15.6 7.4 12 7.4Z" fill="#ef5466" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M8.6 7.4C9.8 5.2 14.2 5.2 15.4 7.4C13.8 8.6 10.2 8.6 8.6 7.4Z" fill="#7fd173" stroke="${STROKE}" stroke-width="1.4"/>
    <circle cx="10" cy="12" r="0.8" fill="#ffe6a8"/>
    <circle cx="14" cy="12.5" r="0.8" fill="#ffe6a8"/>
    <circle cx="12" cy="15.4" r="0.8" fill="#ffe6a8"/>
  `,

  crop_blueberry: `
    <circle cx="9.2" cy="13.8" r="4" fill="#5b84e6" stroke="${STROKE}" stroke-width="1.6"/>
    <circle cx="15" cy="14.2" r="3.8" fill="#4e74d4" stroke="${STROKE}" stroke-width="1.6"/>
    <circle cx="12.2" cy="9.4" r="3.8" fill="#6b94f5" stroke="${STROKE}" stroke-width="1.6"/>
    <circle cx="11.2" cy="8.4" r="1" fill="#cce0ff"/>
  `,

  crop_wheat: `
    <path d="M12 20.4V5.6" stroke="#d9a13b" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="9.4" cy="9.2" rx="1.6" ry="2.6" transform="rotate(-28 9.4 9.2)" fill="#f7cf60" stroke="${STROKE}" stroke-width="1.2"/>
    <ellipse cx="14.6" cy="9.2" rx="1.6" ry="2.6" transform="rotate(28 14.6 9.2)" fill="#f7cf60" stroke="${STROKE}" stroke-width="1.2"/>
    <ellipse cx="9.4" cy="13.8" rx="1.6" ry="2.6" transform="rotate(-28 9.4 13.8)" fill="#f0be4a" stroke="${STROKE}" stroke-width="1.2"/>
    <ellipse cx="14.6" cy="13.8" rx="1.6" ry="2.6" transform="rotate(28 14.6 13.8)" fill="#f0be4a" stroke="${STROKE}" stroke-width="1.2"/>
  `,

  crop_mushroom: `
    <path d="M5.6 13.2C5.6 8.6 8.4 5.8 12 5.8C15.6 5.8 18.4 8.6 18.4 13.2Z" fill="#c77e48" stroke="${STROKE}" stroke-width="1.7"/>
    <rect x="9.6" y="13.2" width="4.8" height="6.2" rx="1.6" fill="#fff0d4" stroke="${STROKE}" stroke-width="1.6"/>
  `,

  crop_glow_mushroom: `
    <path d="M5.6 13.2C5.6 8.6 8.4 5.8 12 5.8C15.6 5.8 18.4 8.6 18.4 13.2Z" fill="#78f2d4" stroke="${STROKE}" stroke-width="1.7"/>
    <rect x="9.8" y="13.2" width="4.4" height="6.2" rx="1.5" fill="#e8fff9" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="12" cy="9.4" r="1.4" fill="#ffffff"/>
  `,

  crop_pumpkin: `
    <ellipse cx="12" cy="13.8" rx="7.6" ry="5.8" fill="#f28c38" stroke="${STROKE}" stroke-width="1.7"/>
    <ellipse cx="12" cy="13.8" rx="3.8" ry="5.6" fill="#ffa447" stroke="${STROKE}" stroke-width="1.4"/>
    <path d="M12 8.2C12 6 13.4 4.8 15 4.8" fill="none" stroke="#629e44" stroke-width="2.1" stroke-linecap="round"/>
  `,

  crop_clover: `
    <circle cx="9.2" cy="9.4" r="3.4" fill="#7bd669" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="14.8" cy="9.4" r="3.4" fill="#7bd669" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="9.2" cy="14.4" r="3.4" fill="#6ac259" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="14.8" cy="14.4" r="3.4" fill="#6ac259" stroke="${STROKE}" stroke-width="1.5"/>
    <path d="M12 14.4V20.2" stroke="${STROKE}" stroke-width="1.7" stroke-linecap="round"/>
  `,

  crop_rare_flower: `
    <path d="M12 5.4L14.4 10.6L19.6 11.4L15.6 14.8L16.6 19.6L12 17L7.4 19.6L8.4 14.8L4.4 11.4L9.6 10.6L12 5.4Z" fill="#e69eff" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="12" cy="12.8" r="2.6" fill="#ffe899" stroke="${STROKE}" stroke-width="1.3"/>
  `,

  critter_firefly: `
    <ellipse cx="12" cy="13.8" rx="4.2" ry="3.2" fill="#d9ff66" stroke="${STROKE}" stroke-width="1.5"/>
    <ellipse cx="8.6" cy="9.8" rx="3" ry="1.8" transform="rotate(-25 8.6 9.8)" fill="#e8fbff" stroke="${STROKE}" stroke-width="1.2"/>
    <ellipse cx="15.4" cy="9.8" rx="3" ry="1.8" transform="rotate(25 15.4 9.8)" fill="#e8fbff" stroke="${STROKE}" stroke-width="1.2"/>
  `,

  critter_butterfly: `
    <ellipse cx="8" cy="10.2" rx="4.2" ry="3.4" fill="#ffb86b" stroke="${STROKE}" stroke-width="1.5"/>
    <ellipse cx="16" cy="10.2" rx="4.2" ry="3.4" fill="#ffb86b" stroke="${STROKE}" stroke-width="1.5"/>
    <ellipse cx="8.8" cy="15.2" rx="3.2" ry="2.6" fill="#ffe082" stroke="${STROKE}" stroke-width="1.5"/>
    <ellipse cx="15.2" cy="15.2" rx="3.2" ry="2.6" fill="#ffe082" stroke="${STROKE}" stroke-width="1.5"/>
    <rect x="11" y="7.4" width="2" height="10" rx="1" fill="${STROKE}"/>
  `,

  critter_earthworm: `
    <path d="M5.4 15.6C7.6 11.2 10.4 11.2 12 14.2C13.6 17.2 16.4 17.2 18.8 11.8" fill="none" stroke="#f29999" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M5.4 15.6C7.6 11.2 10.4 11.2 12 14.2C13.6 17.2 16.4 17.2 18.8 11.8" fill="none" stroke="${STROKE}" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>
  `,

  critter_snail: `
    <path d="M5 17.6H18.4C19.4 17.6 19.6 15.4 17.8 15.2H6.4C4.8 15.2 4.2 17.6 5 17.6Z" fill="#f2d6a7" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="11.4" cy="12" r="4.6" fill="#c9854a" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M11.4 12C12.4 12 13 11.2 13 10.4C13 9.2 11.8 8.6 10.6 9C9.4 9.4 9 10.8 9.6 12" fill="none" stroke="#fff0d4" stroke-width="1.3" stroke-linecap="round"/>
  `,

  critter_beetle: `
    <ellipse cx="12" cy="13.2" rx="5.4" ry="6" fill="#7aa663" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M12 7.4V19M7.2 11.4H16.8" stroke="${STROKE}" stroke-width="1.4"/>
    <path d="M9.6 7.4L7.8 4.8M14.4 7.4L16.2 4.8" stroke="${STROKE}" stroke-width="1.6" stroke-linecap="round"/>
  `,

  critter_ladybug: `
    <circle cx="12" cy="13.2" r="5.8" fill="#eb5757" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M8.2 9.4C9.2 7.6 14.8 7.6 15.8 9.4Z" fill="${STROKE}"/>
    <path d="M12 9.4V19" stroke="${STROKE}" stroke-width="1.5"/>
    <circle cx="9.6" cy="12.6" r="1.1" fill="${STROKE}"/>
    <circle cx="14.4" cy="12.6" r="1.1" fill="${STROKE}"/>
    <circle cx="10.2" cy="15.8" r="1" fill="${STROKE}"/>
    <circle cx="13.8" cy="15.8" r="1" fill="${STROKE}"/>
  `,

  compendium: `
    <rect x="5" y="4.6" width="14" height="15.2" rx="2.2" fill="#c98344" stroke="${STROKE}" stroke-width="1.8"/>
    <path d="M8.4 4.8V19.6" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M12.4 9.4C13.8 8.2 15.8 8.6 16 10.2C14.8 11.4 13 11.2 12.4 9.4Z" fill="#8be07b" stroke="${STROKE}" stroke-width="1.2"/>
    <path d="M11 14.6H16.4" stroke="#fff3d6" stroke-width="1.6" stroke-linecap="round"/>
  `,

  water: `
    <path d="M12 4.2C12 4.2 6.8 10.8 6.8 14.6C6.8 17.5 9.1 19.8 12 19.8C14.9 19.8 17.2 17.5 17.2 14.6C17.2 10.8 12 4.2 12 4.2Z" fill="#73d8ff" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M9.6 14.6C9.6 16 10.6 17 12 17.2" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>
  `,

  compost: `
    <path d="M5 17.8C5.8 13.4 8.6 10.6 12 10.6C15.4 10.6 18.2 13.4 19 17.8Z" fill="#784b2a" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M12 10.6V6.8M12 8.4C10.2 6.8 8.4 7.2 8.2 8.8C9.8 9.6 11.2 9.4 12 8.4Z" fill="#8be07b" stroke="${STROKE}" stroke-width="1.3"/>
  `,

  trophy: `
    <path d="M7.4 5.4H16.6V10.4C16.6 13.2 14.5 15.2 12 15.2C9.5 15.2 7.4 13.2 7.4 10.4V5.4Z" fill="#ffd859" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M7.4 7H4.8C4.8 9.8 6 11.4 7.4 11.4M16.6 7H19.2C19.2 9.8 18 11.4 16.6 11.4" fill="none" stroke="${STROKE}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M12 15.2V18.4M8.8 18.8H15.2" stroke="${STROKE}" stroke-width="2" stroke-linecap="round"/>
  `,

  upgrade: `
    <circle cx="12" cy="12" r="8" fill="#8be07b" fill-opacity="0.28" stroke="#9ef08d" stroke-width="1.8"/>
    <path d="M12 16.6V7.6M8.4 11.2L12 7.6L15.6 11.2" fill="none" stroke="#fff7df" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  kingdom: `
    <path d="M4.8 17.6L6.4 9.2L10 12.2L12 7.2L14 12.2L17.6 9.2L19.2 17.6H4.8Z" fill="#ffd859" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M6.4 19.6H17.6" stroke="#ffe7ad" stroke-width="2" stroke-linecap="round"/>
  `,

  menu_cottage: `
    <path d="M3.4 11.4L12 4.2L20.6 11.4" fill="#d97b38" stroke="${STROKE}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M5.6 10.6V19.2C5.6 19.8 6.1 20.2 6.7 20.2H17.3C17.9 20.2 18.4 19.8 18.4 19.2V10.6Z" fill="#f7dca4" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M9.6 20.2V14.4C9.6 13.1 10.7 12.1 12 12.1C13.3 12.1 14.4 13.1 14.4 14.4V20.2" fill="#9c5e31" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="13.1" cy="16.4" r="0.85" fill="#ffe9a6"/>
    <circle cx="12" cy="8.8" r="1.4" fill="#fff2b8" stroke="${STROKE}" stroke-width="1.2"/>
  `,

  menu_sprout: `
    <path d="M12 19.8V11.2" stroke="#538f40" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M12 12.4C11.7 8.4 8.2 6.2 4.8 7.2C5.4 11.1 8.4 13.2 12 12.4Z" fill="#97dc78" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M12 10.8C12.3 6.8 15.8 4.6 19.2 5.6C18.6 9.5 15.6 11.6 12 10.8Z" fill="#77c65f" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M7.6 19.6C8.4 17.5 10 16.6 12 16.6C14 16.6 15.6 17.5 16.4 19.6Z" fill="#8f5830" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <ellipse cx="12" cy="17.8" rx="1.6" ry="2.2" fill="#f4d48e" stroke="${STROKE}" stroke-width="1.2"/>
  `,

  menu_gear: `
    <path d="M10.4 3.4H13.6L14.2 5.7C15 6 15.7 6.4 16.3 7L18.5 6.3L20.1 9.1L18.4 10.7C18.6 11.6 18.6 12.4 18.4 13.3L20.1 14.9L18.5 17.7L16.3 17C15.7 17.6 15 18 14.2 18.3L13.6 20.6H10.4L9.8 18.3C9 18 8.3 17.6 7.7 17L5.5 17.7L3.9 14.9L5.6 13.3C5.4 12.4 5.4 11.6 5.6 10.7L3.9 9.1L5.5 6.3L7.7 7C8.3 6.4 9 6 9.8 5.7Z" fill="#d99a54" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <circle cx="12" cy="12" r="3.4" fill="#fff1cf" stroke="${STROKE}" stroke-width="1.6"/>
    <circle cx="12" cy="12" r="1.2" fill="#8c542b"/>
  `,

  menu_book: `
    <path d="M4.6 5.8C4.6 4.9 5.3 4.2 6.2 4.2H17.6C18.5 4.2 19.2 4.9 19.2 5.8V18.4C19.2 19.3 18.5 20 17.6 20H6.2C5.3 20 4.6 19.3 4.6 18.4Z" fill="#d98c4a" stroke="${STROKE}" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M7.8 4.4V19.8" stroke="${STROKE}" stroke-width="1.6"/>
    <rect x="9.6" y="7.4" width="7.2" height="4.8" rx="1.2" fill="#fff4d6" stroke="${STROKE}" stroke-width="1.2"/>
    <path d="M11.6 10.6C12.5 9.2 14.2 9.2 14.8 10.4C13.9 11.3 12.4 11.4 11.6 10.6Z" fill="#84cc6b"/>
    <path d="M10.2 15.2H16.4" stroke="#fff3d6" stroke-width="1.6" stroke-linecap="round"/>
  `,

  ui_click: `
    <circle cx="12" cy="12" r="7.6" fill="#f7cf78" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M9.4 12.2L11.4 14.2L15.2 9.8" fill="none" stroke="${STROKE}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  dynamic_bg: `
    <rect x="3.8" y="5.2" width="16.4" height="13.6" rx="3" fill="#8dc478" stroke="${STROKE}" stroke-width="1.7"/>
    <path d="M4 14.2L8.6 10.4L12.6 13.8L15.6 11.2L20 14.8V16.8C20 17.9 19.1 18.8 18 18.8H6C4.9 18.8 4 17.9 4 16.8Z" fill="#b87640" stroke="${STROKE}" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="15.8" cy="8.6" r="1.7" fill="#ffe67a" stroke="${STROKE}" stroke-width="1.1"/>
  `,

  motion_fx: `
    <path d="M12 3.8L13.8 9.2L19.2 11L13.8 12.8L12 18.2L10.2 12.8L4.8 11L10.2 9.2Z" fill="#ffe17d" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="18.2" cy="6.2" r="1.4" fill="#fff5cc" stroke="${STROKE}" stroke-width="1"/>
    <circle cx="6.2" cy="17.2" r="1.3" fill="#a6eb8a" stroke="${STROKE}" stroke-width="1"/>
  `,
};

export function svgIcon(name: IconName, className = 'ui-svg'): string {
  const inner = ICON_PATHS[name] ?? ICON_PATHS.relic_unknown;
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${inner}</svg>`;
}

export function hydrateStaticIcons(root: ParentNode = document): void {
  const nodes = root.querySelectorAll<HTMLElement>('[data-icon]');
  for (const el of nodes) {
    const key = el.dataset.icon as IconName | undefined;
    if (!key) continue;
    const cls = el.dataset.iconClass || 'ui-svg';
    el.innerHTML = svgIcon(key, cls);
  }
}
