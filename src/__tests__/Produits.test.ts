describe('Test Produits', () => {
  test('getAll', () => {
    function getAll(){
        return [
            {
                id:1,
                nom:"Solo",
                email:"solo.xcom",
                mdp:"solo"
            }
        ]
    }
    expect(getAll()).toBe([
        {
            id:1,
            nom:"Solo",
            email:"solo.xcom",
            mdp:"solo"
        }
    ]);
  });
});