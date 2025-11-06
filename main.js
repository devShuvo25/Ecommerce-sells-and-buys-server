const express = require('express');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const admin = require("firebase-admin");
const app = express();
const cors = require('cors');
app.use(cors());
app.use(express.json());

const serviceAccount = require("./firebase-admin-token.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const verifyToken = async (req,res,next) => {
  if(!req?.headers?.authorization){
    return res.status(401).send({messase : 'Unauthoeized acces'});
  }
  console.log(req.headers.authorization)
  const token = req.headers.authorization.split(' ')[1];
  console.log(token)

  if(!token){
    return res.status(401).send({messase : 'Unauthoeized acces'});
  }
  if(token){
    await admin.auth().verifyIdToken(token)
    return next();
  }
}

const uri = "mongodb+srv://custommerDb:lmsNbh7UYvTP7guS@cluster0.jeqeofo.mongodb.net/?appName=Cluster0";
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

const port = process.env.PORT || 5000;
app.get('/', (req,res) => {
    res.send('Server is runnig');
    console.log('surver is running');
})

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    const db = client.db('productsDB');
    const productsCollection = db.collection('productsCollection');
    await client.connect();
    
    app.get('/products', async(req,res) => {
      const result = await productsCollection.find().toArray();
      res.send(result);
    })
    // post a product
    app.post('/new-products', verifyToken, async(req,res) => {
      const newProduct = req.body;
      const result = await productsCollection.insertOne(newProduct)
      res.send(result)
      console.log(result);
    })
    // find by query
    app.get('/my-products',verifyToken, async(req,res) => {
      try{
      const email = req.query.email;
      let filter = {};
      if(email){
        filter = {email: email}
        console.log(filter)
        const cursor = productsCollection.find(filter);
        const result = await cursor.toArray();
        res.send(result)
        console.log(result)
      }
      }
      catch(err){
        console.log(err)
      }
     
     
    })

// find by id 
app.get('/current-product', verifyToken,async (req,res) => {
  const id = req.query._id;
  let filter = {};
  if(id){
    filter = {_id: new ObjectId(id)}
    const result = await productsCollection.findOne(filter);
    res.send(result)
  }

})
// delet
  app.delete("/delete-this-product", async(req,res) => {
    console.log('hitted on this route');
    const id = req.query._id;
    console.log(id)
    const query = {_id : new ObjectId(id)}
    console.log(query)
    const result = await productsCollection.deleteOne(query);
    res.send(result)
  })
  // update
    app.patch('/update-products', async (req,res) => {
    const id = req.query._id;
    const filter = {_id: new ObjectId(id)}
    console.log(filter)
    const update = {
      $set : {
        title: req.body.title,
        category: req.body.category,
        photoURL: req.body.photoURL,
        price: req.body.price,
        stock:req.body.stock
      }
    }
    const result = await productsCollection.updateOne(filter,update)
    res.send(result)
    console.log(result)
  })
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {

  }
}
run().catch(console.dir);

app.listen(port, () => {
    console.log(`Server is running on port http://localhost:${port}`);
})