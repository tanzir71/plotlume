import { PlotlumeValidationError } from './errors.js';
import type { ScalarValue } from './scalar.js';

export interface CsvCell {
  readonly text: string;
  readonly quoted: boolean;
}

function invalid(message: string): never {
  throw new PlotlumeValidationError('INVALID_DATASET', message);
}

export function parseCsvRecords(content: string, maximumRecords: number): CsvCell[][] {
  const records: CsvCell[][] = [];
  let record: CsvCell[] = [];
  let text = '';
  let quoted = false;
  let inQuotes = false;
  let closedQuote = false;

  const pushCell = (): void => {
    record.push({ text, quoted });
    text = '';
    quoted = false;
    closedQuote = false;
  };
  const pushRecord = (): void => {
    pushCell();
    records.push(record);
    record = [];
    if (records.length > maximumRecords) invalid('CSV exceeds the maximum of 2,000 rows');
  };

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    if (inQuotes) {
      if (character === '"') {
        if (content[index + 1] === '"') {
          text += '"';
          index += 1;
        } else {
          inQuotes = false;
          closedQuote = true;
        }
      } else {
        text += character;
      }
      continue;
    }

    if (closedQuote && character !== ',' && character !== '\r' && character !== '\n') {
      invalid('Unexpected character after closing CSV quote');
    }
    if (character === '"') {
      if (text.length > 0 || closedQuote) invalid('Unexpected quote in unquoted CSV field');
      quoted = true;
      inQuotes = true;
    } else if (character === ',') {
      pushCell();
    } else if (character === '\r' || character === '\n') {
      if (character === '\r' && content[index + 1] === '\n') index += 1;
      pushRecord();
    } else {
      text += character;
    }
  }

  if (inQuotes) invalid('Unterminated quoted CSV field');
  if (text.length > 0 || quoted || record.length > 0 || content.endsWith(',')) pushRecord();
  return records;
}

const numericLiteral = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

export function coerceCsvCell(cell: CsvCell): ScalarValue {
  if (cell.quoted) return cell.text;
  if (cell.text === '') return null;
  if (cell.text === 'true') return true;
  if (cell.text === 'false') return false;
  if (numericLiteral.test(cell.text)) {
    const value = Number(cell.text);
    if (!Number.isFinite(value)) invalid('CSV numeric values must be finite');
    return value;
  }
  return cell.text;
}
