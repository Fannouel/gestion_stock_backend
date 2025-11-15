import { PrismaClient, type Transaction } from "../../generated/prisma/index.js";
import { type Request, type Response } from "express";

const prisma:PrismaClient = new PrismaClient()

interface Bilan{
    revenus : number,
    depense : number,
    variation : string
}

interface Stats {
    semaine : string,
    revenus : number,
    depense : number
}

interface DateInterval{
    debut: number,
    fin: number
}

export default class FinanceController{

    static async weeklyRevenue(){

        let actualWeekStats:Stats = {
            semaine: "actuelle",
            revenus:0,
            depense:0
        }
        let lastWeekStats = {
            semaine: "actuelle",
            revenus:0,
            depense:0
        }

        let thisWeek = this.getParsedActualWeek()
        let lastWeek = this.getLastWeek()

        actualWeekStats.semaine = `${thisWeek.d} à ${thisWeek.f}`
        lastWeekStats.semaine = `${lastWeek.d} à ${lastWeek.f}`

        const mouvements:Transaction[] = await prisma.transaction.findMany()

        mouvements.map(m=>{
            if(m.type.toLowerCase()=="sortie"){
                if(m.date.toLocaleDateString()<thisWeek.f && m.date.toLocaleDateString()>thisWeek.d){
                    actualWeekStats.revenus += m.prixUnitaire * m.quantite
                }else if(m.date.toLocaleDateString()<lastWeek.f && m.date.toLocaleDateString()>lastWeek.d){
                    lastWeekStats.revenus += m.prixUnitaire * m.quantite
                }
            }else{
                if(m.date.toLocaleDateString()<thisWeek.f && m.date.toLocaleDateString()>thisWeek.d){
                    actualWeekStats.depense += m.prixUnitaire * m.quantite
                }else if(m.date.toLocaleDateString()<lastWeek.f && m.date.toLocaleDateString()>lastWeek.d){
                    lastWeekStats.depense += m.prixUnitaire * m.quantite
                }
            }
        })

        return {lastWeekStats,actualWeekStats,variation:this.calculateVariation({lastWeekStats,actualWeekStats})}
    }

    static async bilan():Promise<Bilan>{
        let bilan:Bilan = {
            revenus : 0,
            depense : 0,
            variation : '0%'
        }

        const mouvements:Transaction[] = await prisma.transaction.findMany()

        mouvements.map(m=>{
            if(m.type.toLowerCase()==="sortie"){
                bilan.revenus += m.prixUnitaire * m.quantite
            }else{
                bilan.depense += m.prixUnitaire * m.quantite
            }
        })

        if(bilan.depense===0 && bilan.revenus ===0){
            bilan.variation = '0%'
        }else if(bilan.revenus!==0 && bilan.depense>=0){
            bilan.variation = `${Math.round(100 - (bilan.depense*100 / bilan.revenus))}%`
        }else{
            bilan.variation = `${Math.round(100 - (bilan.revenus*100 / bilan.depense))}%`
        }

        return bilan
    }

    private static getThisWeek():DateInterval{
        let dateDuWeek = new Date().getDay()
        return {debut:new Date().getDate() - (dateDuWeek-1),fin:new Date().getDate() + (7-dateDuWeek)}
    }

    private static getParsedActualWeek():{d:string,f:string}{
        return this.parseDate(this.getThisWeek())
    }

    private static getLastWeek():{d:string,f:string}{
        const actualWeek = this.getThisWeek()

        return this.parseDate({debut: actualWeek.debut - 7,fin:actualWeek.debut - 1})
    }

    private static parseDate(date:DateInterval):{d:string,f:string}{
        return {
            d:new Date(`${new Date().getMonth()+1}-${date.debut}-${new Date().getFullYear()}`).toLocaleDateString(),
            f:new Date(`${new Date().getMonth()+1}-${date.fin}-${new Date().getFullYear()}`).toLocaleDateString()
        }
    }

    private static calculateVariation(data:{lastWeekStats:Stats,actualWeekStats:Stats}):String{
        const lastWeekRevenue = data.lastWeekStats.revenus
        const actualWeekRevenue = data.actualWeekStats.revenus
        let variation = '0%'

        
        if(actualWeekRevenue<lastWeekRevenue && actualWeekRevenue>0){
            variation = `-${100 - (lastWeekRevenue*100/actualWeekRevenue)}%`
        }else if(lastWeekRevenue>0){
            variation = `${100 - (actualWeekRevenue*100/lastWeekRevenue)}%`
        }else if(lastWeekRevenue>=0 && actualWeekRevenue>0){
            variation = `${100 - (lastWeekRevenue*100/actualWeekRevenue)}%`
        }

        return variation
    }
}