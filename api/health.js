export default function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 res.status(200).json({service:'ProcureShield AI',status:'ready',modelConfigured:Boolean(process.env.MODEL_API_KEY)})
}
