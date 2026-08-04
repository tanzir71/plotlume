const namedColors = new Set(
  (
    'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue ' +
    'blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk ' +
    'crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki ' +
    'darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen ' +
    'darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue ' +
    'dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite ' +
    'gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki ' +
    'lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan ' +
    'lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen ' +
    'lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen ' +
    'magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen ' +
    'mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream ' +
    'mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid ' +
    'palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum ' +
    'powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown ' +
    'seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen ' +
    'steelblue tan teal thistle tomato transparent turquoise violet wheat white whitesmoke yellow yellowgreen'
  ).split(' '),
);

const numeric = '(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
const percentage = new RegExp(`^${numeric}%$`);

function within(value: string, maximum: number): boolean {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= maximum;
}

function validRgbChannel(value: string): boolean {
  return value.endsWith('%') ? percentage.test(value) && within(value, 100) : within(value, 255);
}

function validAlpha(value: string): boolean {
  return value.endsWith('%') ? percentage.test(value) && within(value, 100) : within(value, 1);
}

function splitFunction(value: string): { name: string; parts: string[] } | undefined {
  const match = /^([a-z]+)\(([^()]*)\)$/i.exec(value);
  if (!match?.[1] || match[2] === undefined || /[;{}<>`]/.test(match[2])) return undefined;
  const normalized = match[2]
    .replace(/,/g, ' ')
    .replace(/\s*\/\s*/g, ' / ')
    .trim();
  return { name: match[1].toLowerCase(), parts: normalized.split(/\s+/) };
}

function validRgb(parts: string[], legacyAlpha = false): boolean {
  if (legacyAlpha && parts.length === 4) {
    return parts.slice(0, 3).every(validRgbChannel) && validAlpha(parts[3] ?? '');
  }
  const slash = parts.indexOf('/');
  const channels = slash < 0 ? parts : parts.slice(0, slash);
  const alpha = slash < 0 ? undefined : parts[slash + 1];
  return (
    channels.length === 3 &&
    channels.every(validRgbChannel) &&
    (alpha === undefined || (parts.length === 5 && validAlpha(alpha)))
  );
}

function validHsl(parts: string[], legacyAlpha = false): boolean {
  if (legacyAlpha && parts.length === 4) {
    return validHsl([...parts.slice(0, 3), '/', parts[3] ?? '']);
  }
  const slash = parts.indexOf('/');
  const channels = slash < 0 ? parts : parts.slice(0, slash);
  const alpha = slash < 0 ? undefined : parts[slash + 1];
  return (
    channels.length === 3 &&
    /^-?\d+(?:\.\d+)?(?:deg|grad|rad|turn)?$/.test(channels[0] ?? '') &&
    channels.slice(1).every((part) => percentage.test(part) && within(part, 100)) &&
    (alpha === undefined || (parts.length === 5 && validAlpha(alpha)))
  );
}

export function isCssColor(value: string): boolean {
  const color = value.trim().toLowerCase();
  if (/^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(color)) return true;
  if (namedColors.has(color)) return true;
  const parsed = splitFunction(color);
  if (!parsed) return false;
  if (parsed.name === 'rgb' || parsed.name === 'rgba') {
    return validRgb(parsed.parts, parsed.name === 'rgba');
  }
  if (parsed.name === 'hsl' || parsed.name === 'hsla') {
    return validHsl(parsed.parts, parsed.name === 'hsla');
  }
  if (!['hwb', 'lab', 'lch', 'oklab', 'oklch'].includes(parsed.name)) return false;
  return (
    parsed.parts.length >= 3 &&
    parsed.parts.length <= 5 &&
    parsed.parts.every((part) =>
      part === '/' ? true : /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:%|deg|grad|rad|turn)?$/.test(part),
    )
  );
}
