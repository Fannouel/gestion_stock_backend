const addNewProduct = async ()=>{
    const form = document.getElementById('form-product')
    const nameProductInput = document.getElementById('nom')
    const qteProductInput = document.getElementById('qte')
    const typeProductInput = document.getElementById('type')
    const priceProductInput = document.getElementById('prix')
    
    const data = new FormData()
    data.append('nom',nameProductInput.value)
    data.append('quantite',qteProductInput.value)
    data.append('prixAchat',parseInt(priceProductInput.value))
    data.append('prixVente',0)
    data.append('numero',`${nameProductInput.value.substring(0,1)+new Date().getDate().toLocaleString()}`)

    const response = await fetch("http://localhost:3000/stock/produit",{
        method:'POST',
        data:data
    })

    console.log(
        {
            nom: nameProductInput.value,
            qte: qteProductInput.value,
            type: typeProductInput.value,
            prixAchat: priceProductInput.value,
            prixVente:0
        },response
    )
}

const btnConfirmProductSubmit = document.getElementById('btn-confirm')

btnConfirmProductSubmit.addEventListener('click',(e)=>{
    e.preventDefault()
    addNewProduct()
})