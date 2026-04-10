const GLOBAL_UNITS: {
    nom_unite: string,
    symbol: string,
    type: string,
    base_unit: string,
    valeur_conversion: number
}[] = [
        {
            nom_unite: "kilogramme",
            symbol: "Kg",
            type: "poids",
            base_unit: "g",
            valeur_conversion: 1000
        },
        {
            nom_unite: "gramme",
            symbol: "g",
            type: "poids",
            base_unit: "g",
            valeur_conversion: 1
        },
        {
            nom_unite: "Litre",
            symbol: "L",
            type: "volume",
            base_unit: "ml",
            valeur_conversion: 1000
        },
        {
            nom_unite: "millilitre",
            symbol: "ml",
            type: "volume",
            base_unit: "ml",
            valeur_conversion: 1
        },
        {
            nom_unite: "mètre",
            symbol: "m",
            type: "longueur",
            base_unit: "m",
            valeur_conversion: 1
        },
        {
            nom_unite: "pièce",
            symbol: "pc",
            type: "unite",
            base_unit: "pc",
            valeur_conversion: 1
        }
    ]

export default GLOBAL_UNITS