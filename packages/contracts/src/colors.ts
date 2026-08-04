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

const numberPattern = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
const anglePattern = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:deg|grad|rad|turn)?$/;

function bounded(value: string, maximum: number): boolean {
  if (!numberPattern.test(value)) return false;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= maximum;
}

function percentage(value: string): boolean {
  return value.endsWith('%') && bounded(value.slice(0, -1), 100);
}

function alpha(value: string): boolean {
  return percentage(value) || bounded(value, 1);
}

function rgbChannel(value: string): boolean {
  return percentage(value) || bounded(value, 255);
}

function hue(value: string): boolean {
  return anglePattern.test(value) && Number.isFinite(Number.parseFloat(value));
}

function splitModern(body: string): { channels: string[]; alpha?: string } | undefined {
  const sections = body.split('/').map((section) => section.trim());
  if (sections.length > 2 || sections.some((section) => section.length === 0)) return undefined;
  const channels = sections[0]?.split(/\s+/) ?? [];
  const alphaValue = sections[1];
  if (alphaValue?.includes(' ')) return undefined;
  return alphaValue === undefined ? { channels } : { channels, alpha: alphaValue };
}

function validRgb(name: string, body: string): boolean {
  if (body.includes(',')) {
    if (body.includes('/')) return false;
    const parts = body.split(',').map((part) => part.trim());
    if (parts.some((part) => part.length === 0)) return false;
    const channels = parts.slice(0, 3);
    const sameChannelUnits = channels.every(
      (channel) => channel.endsWith('%') === channels[0]?.endsWith('%'),
    );
    if (!sameChannelUnits || !channels.every(rgbChannel)) return false;
    if (name === 'rgb') return parts.length === 3;
    return name === 'rgba' && parts.length === 4 && alpha(parts[3]!);
  }
  const parsed = splitModern(body);
  if (!parsed || parsed.channels.length !== 3 || !parsed.channels.every(rgbChannel)) return false;
  if (name === 'rgba' && parsed.alpha === undefined) return false;
  return parsed.alpha === undefined || alpha(parsed.alpha);
}

function validHsl(name: string, body: string): boolean {
  if (body.includes(',')) {
    if (body.includes('/')) return false;
    const parts = body.split(',').map((part) => part.trim());
    if (parts.some((part) => part.length === 0)) return false;
    const channelsValid =
      hue(parts[0] ?? '') && percentage(parts[1] ?? '') && percentage(parts[2] ?? '');
    if (!channelsValid) return false;
    return name === 'hsl' ? parts.length === 3 : parts.length === 4 && alpha(parts[3]!);
  }
  const parsed = splitModern(body);
  if (
    !parsed ||
    parsed.channels.length !== 3 ||
    !hue(parsed.channels[0] ?? '') ||
    !percentage(parsed.channels[1] ?? '') ||
    !percentage(parsed.channels[2] ?? '')
  ) {
    return false;
  }
  if (name === 'hsla' && parsed.alpha === undefined) return false;
  return parsed.alpha === undefined || alpha(parsed.alpha);
}

function validOklch(body: string): boolean {
  if (body.includes(',')) return false;
  const parsed = splitModern(body);
  if (!parsed || parsed.channels.length !== 3) return false;
  const [lightness = '', chroma = '', hueValue = ''] = parsed.channels;
  const validLightness = percentage(lightness) || bounded(lightness, 1);
  return (
    validLightness &&
    numberPattern.test(chroma) &&
    Number(chroma) >= 0 &&
    hue(hueValue) &&
    (parsed.alpha === undefined || alpha(parsed.alpha))
  );
}

export function isCssColor(value: string): boolean {
  const color = value.trim().toLowerCase();
  if (/^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(color)) return true;
  if (namedColors.has(color)) return true;
  const parsed = /^([a-z]+)\(([^()]*)\)$/i.exec(color);
  const name = parsed?.[1];
  const body = parsed?.[2]?.trim();
  if (!name || !body || /[;{}<>`]/.test(body)) return false;
  if (name === 'rgb' || name === 'rgba') return validRgb(name, body);
  if (name === 'hsl' || name === 'hsla') return validHsl(name, body);
  return name === 'oklch' && validOklch(body);
}
