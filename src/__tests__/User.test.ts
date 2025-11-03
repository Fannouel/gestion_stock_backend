describe('Exemple de test', () => {
  test('devrait additionner deux nombres', () => {
    const sum = (a: number, b: number) => a + b;
    expect(sum(1, 2)).toBe(3);
  });
});