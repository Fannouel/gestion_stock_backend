// src/controller/admin/PayController.ts
import axios from "axios"
import dotenv from "dotenv"
import https from 'https'

dotenv.config()

interface payData {
    amount: number,
    description: string,
    customerNumber: string
}

export const generateToken = async (data: payData): Promise<any> => {
    try {
        const params: URLSearchParams = new URLSearchParams()
        params.append("grant_type", "client_credentials")
        params.append("scope", "EXT_INT_MVOLA_SCOPE")

        const httpsAgent = new https.Agent({
            family: 4,                    // ← corrected: number instead of string
            rejectUnauthorized: false,    // ← keep only for testing – remove in production!
            timeout: 15000,
        });

        const resp = await axios.post(`${process.env.MVOLA_API_PRODUCT_URL}/token`, params, {
            headers: {
                Authorization: `Basic ${Buffer.from(`${process.env.MVOLA_API_CONSUMMER_KEY}:${process.env.MVOLA_API_CONSUMMER_SECRET}`).toString("base64")}`,
                "Content-Type": "application/x-www-form-urlencoded"
            },
            timeout: 10000,  // 10 seconds timeout
            httpsAgent,  // Force IPv4
        });

        console.log({ request: resp.request, response: resp.data });

        const body = {
            amount: 100000,
            currency: "Ar",
            descriptionText: "Test MVola",
            requestingOrganisationTransactionReference: "TX" + Date.now(),
            requestDate: new Date().toISOString(),
            originalTransactionReference: "MVOLA_PAYMENT" + Date.now(),
            debitParty: [{ key: "msisdn", value: "03" }],
            creditParty: [{ key: "msisdn", value: process.env.MVOLA_API_MERCHANT_NUMBER }],
            metadata: [
                { key: "partnerName", value: process.env.MVOLA_API_MERCHANT_NUMBER },
                { key: "fc", value: "USD" },
                { key: "amountFc", value: "1" }
            ]
        };

        const payResponse = await axios.post(`${process.env.MVOLA_API_PRODUCT_URL}/mvola/mm/transactions/type/merchantpay/1.0.0/`, body, {
            headers: {
                Version: "1.0",
                "Content-Type": "application/json",
                "X-CorrelationID": "TX-" + Date.now(),
                UserLanguage: "MG",
                UserAccountIdentifier: `msisdn;${process.env.MVOLA_API_MERCHANT_NUMBER}`,
                partnerName: "MVOLA",
                "Accept-Charset": "UTF-8",
                Authorization: `Bearer ${resp.data.access_token}`,  // Use access_token from response
                "Cache-Control": "no-cache"
            },
            timeout: 10000,
            httpsAgent,
        });

        console.log(payResponse.data);

        return payResponse.data;

    } catch (error: any) {
        console.error('Error in generateToken:', error);
        if (error.code === 'ETIMEDOUT') {
            throw new Error('Connection timeout to MVola API. Please check your network.');
        }
        throw error;
    }
}

export const validPay = async (data: payData): Promise<any> => {
    try {
        const { amount, description, customerNumber } = data
        const params: URLSearchParams = new URLSearchParams()
        params.append("grant_type", "client_credentials")
        params.append("scope", "EXT_INT_MVOLA_SCOPE")
        console.log({ data })

        const httpsAgent = new https.Agent({
            family: 4,                    // ← corrected: number instead of string
            rejectUnauthorized: false,    // ← keep only for testing – remove in production!
            timeout: 15000,
        });

        const resp = await axios.post(`${process.env.MVOLA_API_PRODUCT_URL}/token`, params, {
            headers: {
                Authorization: `Basic ${Buffer.from(`${process.env.MVOLA_API_CONSUMMER_KEY}:${process.env.MVOLA_API_CONSUMMER_SECRET}`).toString("base64")}`,
                "Content-Type": "application/x-www-form-urlencoded"
            },
            timeout: 10000,
            httpsAgent,
            // proxy: {  // Uncomment if needed
            //     protocol: 'http',
            //     host: '192.168.49.1',
            //     port: 8282,
            // }
        });

        console.log({ request: resp.request, response: resp.data });

        const body = {
            amount,
            currency: "Ar",
            descriptionText: description,
            requestingOrganisationTransactionReference: "TX" + Date.now(),
            requestDate: new Date().toISOString(),
            originalTransactionReference: "MVOLA_PAYMENT" + Date.now(),
            debitParty: [{ key: "msisdn", value: customerNumber }],
            creditParty: [{ key: "msisdn", value: process.env.MVOLA_API_MERCHANT_NUMBER }],
            metadata: [
                { key: "partnerName", value: process.env.MVOLA_API_MERCHANT_NUMBER },
                { key: "fc", value: "USD" },
                { key: "amountFc", value: "1" }
            ]
        };

        const payResponse = await axios.post(`${process.env.MVOLA_API_PRODUCT_URL}/mvola/mm/transactions/type/merchantpay/1.0.0/`, body, {
            headers: {
                Version: "1.0",
                "Content-Type": "application/json",
                "X-CorrelationID": "TX-" + Date.now(),
                UserLanguage: "MG",
                UserAccountIdentifier: `msisdn;${process.env.MVOLA_API_MERCHANT_NUMBER}`,
                partnerName: "MVOLA",
                "Accept-Charset": "UTF-8",
                Authorization: `Bearer ${resp.data.access_token}`,
                "Cache-Control": "no-cache"
            },
            timeout: 10000,
            httpsAgent,
        });

        console.log(payResponse.data);

        return payResponse.data;

    } catch (error: any) {
        console.error('Error in validPay:', error);
        if (error.code === 'ETIMEDOUT') {
            throw new Error('Connection timeout to MVola API. Please check your network.');
        }
        throw error;
    }
}