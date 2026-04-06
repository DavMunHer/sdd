import { celsiusToFahrenheit, kmhToMs } from '../../src/converters/unitConverter.js';

describe('unitConverter', () => {
  describe('celsiusToFahrenheit', () => {
    const testCases = [
      { input: 0.0, expected: 32.0 },
      { input: 100.0, expected: 212.0 },
      { input: -40.0, expected: -40.0 },
      { input: 19.5, expected: 67.1 },
      { input: -273.15, expected: -459.7 },
      { input: 37.0, expected: 98.6 },
    ];

    test.each(testCases)(
      'converts $input°C to $expected°F',
      ({ input, expected }) => {
        expect(celsiusToFahrenheit(input)).toBe(expected);
      }
    );

    test('returns a number', () => {
      expect(typeof celsiusToFahrenheit(20)).toBe('number');
    });

    test('handles zero correctly', () => {
      expect(celsiusToFahrenheit(0)).toBe(32);
    });
  });

  describe('kmhToMs', () => {
    const testCases = [
      { input: 0.0, expected: 0.0 },
      { input: 3.6, expected: 1.0 },
      { input: 36.0, expected: 10.0 },
      { input: 10.2, expected: 2.8 },
      { input: 1.0, expected: 0.3 },
      { input: 100.0, expected: 27.8 },
      { input: 360.0, expected: 100.0 },
    ];

    test.each(testCases)(
      'converts $input km/h to $expected m/s',
      ({ input, expected }) => {
        expect(kmhToMs(input)).toBe(expected);
      }
    );

    test('returns a number', () => {
      expect(typeof kmhToMs(10)).toBe('number');
    });

    test('handles zero correctly', () => {
      expect(kmhToMs(0)).toBe(0);
    });

    test('does not return NaN for valid input', () => {
      expect(kmhToMs(100)).not.toBe(NaN);
    });

    test('does not return Infinity for valid input', () => {
      expect(kmhToMs(100)).not.toBe(Infinity);
    });
  });
});
