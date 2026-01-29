interface userLogin{
  nom:String,
  mdp:String
}
describe('Test Utilisateur', () => {
  test('login', () => {
    function login(user:userLogin):String{
      return "logged in"
    }

    expect(login({nom:"Rasolo",mdp:"Solo"})).toBe("logged in");
  });
});