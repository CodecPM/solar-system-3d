export const SUN_DATA = {
  id: 'sun',
  name: 'Sun',
  subtitle: 'G2V Yellow Dwarf Star',
  category: 'Star',
  radius: 6.2,
  rotationSpeed: 0.08,
  color: '#ffaa33',
  accent: '#ff8c24',
  stats: {
    distance: '0.00 AU',
    orbitalPeriod: '230M yr (Galactic)',
    dayLength: '25.4 Earth days',
    radiusKm: '696,340 km',
    surfaceTemp: '5,778 K',
    moons: '8 planets'
  },
  description:
    'Contains 99.86% of the Solar System mass. Nuclear fusion in its core converts 600 million tons of hydrogen into helium every second, radiating energy across space.'
};

export const PLANETS_DATA = [
  {
    id: 'mercury',
    name: 'Mercury',
    subtitle: 'Terrestrial Planet',
    category: 'Inner Planet',
    radius: 0.72,
    semiMajorAxis: 13,
    eccentricity: 0.205,
    inclinationDeg: 7.0,
    orbitalSpeed: 1.6,
    rotationSpeed: 0.04,
    axialTiltDeg: 0.03,
    initialAngle: 0.8,
    textureType: 'mercury',
    color: '#a89f96',
    orbitColor: '#6d6761',
    stats: {
      distance: '0.39 AU',
      orbitalPeriod: '88 days',
      dayLength: '58.6 Earth days',
      radiusKm: '2,439 km',
      surfaceTemp: '-180°C to 430°C',
      moons: '0'
    },
    description:
      'The smallest and innermost planet. Its heavily cratered silicate surface experiences extreme thermal swings due to virtually no atmosphere.'
  },
  {
    id: 'venus',
    name: 'Venus',
    subtitle: 'Terrestrial Planet',
    category: 'Inner Planet',
    radius: 1.18,
    semiMajorAxis: 18.5,
    eccentricity: 0.007,
    inclinationDeg: 3.39,
    orbitalSpeed: 1.18,
    rotationSpeed: -0.02, // Retrograde spin
    axialTiltDeg: 177.4,
    initialAngle: 2.3,
    textureType: 'venus',
    atmosphereColor: '#f0c478',
    atmosphereIntensity: 0.55,
    color: '#e5bb76',
    orbitColor: '#9b7f4c',
    stats: {
      distance: '0.72 AU',
      orbitalPeriod: '225 days',
      dayLength: '243 days (retrograde)',
      radiusKm: '6,052 km',
      surfaceTemp: '464°C',
      moons: '0'
    },
    description:
      'Shrouded in thick sulfuric acid clouds and a runaway CO2 greenhouse atmosphere, Venus is the hottest planet and rotates backwards.'
  },
  {
    id: 'earth',
    name: 'Earth',
    subtitle: 'Terrestrial Ocean World',
    category: 'Inner Planet',
    radius: 1.28,
    semiMajorAxis: 25.5,
    eccentricity: 0.017,
    inclinationDeg: 0.0,
    orbitalSpeed: 0.95,
    rotationSpeed: 0.65,
    axialTiltDeg: 23.44,
    initialAngle: 4.1,
    textureType: 'earth',
    hasClouds: true,
    atmosphereColor: '#4fa8ff',
    atmosphereIntensity: 0.72,
    color: '#4ea1f3',
    orbitColor: '#366899',
    moons: [
      {
        id: 'moon',
        name: 'Moon',
        radius: 0.32,
        distance: 2.6,
        speed: 3.4,
        inclinationDeg: 5.1,
        color: '#b8b8b4',
        textureType: 'cratered'
      }
    ],
    stats: {
      distance: '1.00 AU',
      orbitalPeriod: '365.25 days',
      dayLength: '23h 56m',
      radiusKm: '6,371 km',
      surfaceTemp: '15°C avg',
      moons: '1 (Moon)'
    },
    description:
      'Our home world: the only known body with liquid surface oceans, plate tectonics, a protective magnetosphere, and a biosphere.'
  },
  {
    id: 'mars',
    name: 'Mars',
    subtitle: 'Terrestrial Planet',
    category: 'Inner Planet',
    radius: 0.92,
    semiMajorAxis: 33,
    eccentricity: 0.093,
    inclinationDeg: 1.85,
    orbitalSpeed: 0.74,
    rotationSpeed: 0.62,
    axialTiltDeg: 25.19,
    initialAngle: 5.5,
    textureType: 'mars',
    atmosphereColor: '#e07a4f',
    atmosphereIntensity: 0.35,
    color: '#d96941',
    orbitColor: '#8d4832',
    moons: [
      {
        id: 'phobos',
        name: 'Phobos',
        radius: 0.12,
        distance: 1.6,
        speed: 5.5,
        inclinationDeg: 1.1,
        color: '#918378',
        textureType: 'cratered'
      },
      {
        id: 'deimos',
        name: 'Deimos',
        radius: 0.09,
        distance: 2.2,
        speed: 3.6,
        inclinationDeg: 1.8,
        color: '#9e9288',
        textureType: 'cratered'
      }
    ],
    stats: {
      distance: '1.52 AU',
      orbitalPeriod: '687 days',
      dayLength: '24h 37m',
      radiusKm: '3,390 km',
      surfaceTemp: '-65°C avg',
      moons: '2 (Phobos, Deimos)'
    },
    description:
      'Iron-oxide dust paints its vast canyon systems and Olympus Mons, the tallest volcano in the Solar System.'
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    subtitle: 'Gas Giant',
    category: 'Outer Planet',
    radius: 3.35,
    semiMajorAxis: 51,
    eccentricity: 0.049,
    inclinationDeg: 1.3,
    orbitalSpeed: 0.42,
    rotationSpeed: 1.35,
    axialTiltDeg: 3.13,
    initialAngle: 1.35,
    textureType: 'jupiter',
    atmosphereColor: '#e0b384',
    atmosphereIntensity: 0.28,
    color: '#d8a673',
    orbitColor: '#886a4c',
    moons: [
      { id: 'io', name: 'Io', radius: 0.24, distance: 4.6, speed: 4.5, inclinationDeg: 0.4, color: '#ead25c', textureType: 'io' },
      { id: 'europa', name: 'Europa', radius: 0.21, distance: 5.5, speed: 3.3, inclinationDeg: 0.5, color: '#dcd5c7', textureType: 'ice' },
      { id: 'ganymede', name: 'Ganymede', radius: 0.34, distance: 6.7, speed: 2.3, inclinationDeg: 0.2, color: '#9c9386', textureType: 'cratered' },
      { id: 'callisto', name: 'Callisto', radius: 0.30, distance: 8.1, speed: 1.6, inclinationDeg: 0.3, color: '#78716a', textureType: 'cratered' }
    ],
    stats: {
      distance: '5.20 AU',
      orbitalPeriod: '11.86 years',
      dayLength: '9h 55m',
      radiusKm: '69,911 km',
      surfaceTemp: '-110°C (cloud top)',
      moons: '95 known'
    },
    description:
      'The largest planet in the Solar System, banded by supersonic ammonia clouds and the Great Red Spot, a storm wider than Earth.'
  },
  {
    id: 'saturn',
    name: 'Saturn',
    subtitle: 'Ringed Gas Giant',
    category: 'Outer Planet',
    radius: 2.85,
    semiMajorAxis: 71,
    eccentricity: 0.056,
    inclinationDeg: 2.49,
    orbitalSpeed: 0.31,
    rotationSpeed: 1.22,
    axialTiltDeg: 26.73,
    initialAngle: 3.45,
    textureType: 'saturn',
    atmosphereColor: '#ebd49d',
    atmosphereIntensity: 0.28,
    rings: {
      innerRadius: 3.65,
      outerRadius: 7.2,
      type: 'saturn'
    },
    color: '#e5cb8f',
    orbitColor: '#8b7b55',
    moons: [
      { id: 'enceladus', name: 'Enceladus', radius: 0.16, distance: 7.9, speed: 3.2, inclinationDeg: 0.1, color: '#eef6ff', textureType: 'ice' },
      { id: 'titan', name: 'Titan', radius: 0.36, distance: 9.6, speed: 1.8, inclinationDeg: 0.3, color: '#e2a354', textureType: 'titan' }
    ],
    stats: {
      distance: '9.58 AU',
      orbitalPeriod: '29.45 years',
      dayLength: '10h 33m',
      radiusKm: '58,232 km',
      surfaceTemp: '-140°C (cloud top)',
      moons: '146 known'
    },
    description:
      'Adorned with an expansive ring system of water ice and rocky debris, Saturn is less dense than liquid water.'
  },
  {
    id: 'uranus',
    name: 'Uranus',
    subtitle: 'Ice Giant',
    category: 'Outer Planet',
    radius: 1.95,
    semiMajorAxis: 91,
    eccentricity: 0.046,
    inclinationDeg: 0.77,
    orbitalSpeed: 0.21,
    rotationSpeed: -0.82,
    axialTiltDeg: 97.77,
    initialAngle: 5.05,
    textureType: 'uranus',
    atmosphereColor: '#8be8f2',
    atmosphereIntensity: 0.4,
    rings: {
      innerRadius: 2.55,
      outerRadius: 3.45,
      type: 'uranus'
    },
    color: '#8ce3ee',
    orbitColor: '#4c8089',
    moons: [
      { id: 'titania', name: 'Titania', radius: 0.18, distance: 4.1, speed: 2.4, inclinationDeg: 0.3, color: '#b9c2c6', textureType: 'ice' }
    ],
    stats: {
      distance: '19.2 AU',
      orbitalPeriod: '84 years',
      dayLength: '17h 14m',
      radiusKm: '25,362 km',
      surfaceTemp: '-195°C',
      moons: '28 known'
    },
    description:
      'Tilted nearly 98 degrees on its side, Uranus effectively rolls around the Sun with faint vertical rings and methane-tinted cyan clouds.'
  },
  {
    id: 'neptune',
    name: 'Neptune',
    subtitle: 'Ice Giant',
    category: 'Outer Planet',
    radius: 1.88,
    semiMajorAxis: 110,
    eccentricity: 0.01,
    inclinationDeg: 1.77,
    orbitalSpeed: 0.16,
    rotationSpeed: 0.88,
    axialTiltDeg: 28.32,
    initialAngle: 0.45,
    textureType: 'neptune',
    atmosphereColor: '#4b7bff',
    atmosphereIntensity: 0.48,
    color: '#4b7cf8',
    orbitColor: '#314f99',
    moons: [
      { id: 'triton', name: 'Triton', radius: 0.24, distance: 3.4, speed: -2.2, inclinationDeg: 23.0, color: '#d7cdd4', textureType: 'ice' }
    ],
    stats: {
      distance: '30.05 AU',
      orbitalPeriod: '164.8 years',
      dayLength: '16h 06m',
      radiusKm: '24,622 km',
      surfaceTemp: '-200°C',
      moons: '16 known'
    },
    description:
      'Driven by internal heat, Neptune whips supersonic winds across deep cobalt methane clouds at over 2,000 km/h.'
  },
  {
    id: 'pluto',
    name: 'Pluto',
    subtitle: 'Kuiper Belt Dwarf Planet',
    category: 'Dwarf Planet',
    radius: 0.52,
    semiMajorAxis: 127,
    eccentricity: 0.248,
    inclinationDeg: 17.16,
    orbitalSpeed: 0.115,
    rotationSpeed: -0.2,
    axialTiltDeg: 122.5,
    initialAngle: 2.75,
    textureType: 'pluto',
    color: '#cbb6a2',
    orbitColor: '#6f6259',
    moons: [
      { id: 'charon', name: 'Charon', radius: 0.25, distance: 1.4, speed: 2.0, inclinationDeg: 0.1, color: '#9c9691', textureType: 'cratered' }
    ],
    stats: {
      distance: '39.5 AU',
      orbitalPeriod: '248 years',
      dayLength: '6.4 Earth days',
      radiusKm: '1,188 km',
      surfaceTemp: '-229°C',
      moons: '5 (Charon)'
    },
    description:
      'A nitrogen-glacier world in an inclined, eccentric Kuiper Belt orbit, locked in a mutual tidal dance with its large moon Charon.'
  }
];

export const COMET_DATA = {
  id: 'comet',
  name: "Halley's Comet",
  subtitle: 'Periodic Short-Period Comet',
  category: 'Comet',
  radius: 0.35,
  semiMajorAxis: 62,
  eccentricity: 0.72,
  inclinationDeg: 18.0,
  orbitalSpeed: 0.55,
  initialAngle: 0.9,
  color: '#88e5ff',
  orbitColor: '#3f7c93',
  stats: {
    distance: '0.59 - 35.1 AU',
    orbitalPeriod: '75-76 years',
    dayLength: '2.2 days',
    radiusKm: '5.5 km nucleus',
    surfaceTemp: 'Sublimating near perihelion',
    moons: 'Coma & dual tail'
  },
  description:
    'Sweeps close past the inner planets along a tilted, elongated ellipse, heating its icy nucleus to cast a glowing coma and solar-wind ion tail away from the Sun.'
};
