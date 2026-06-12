// =======================
// FIREBASE CONFIG
// =======================
console.log("app.js loaded ✅");

const firebaseConfig = {
    apiKey: "AIzaSyAl29tsPxVveXQpYnKuHp1K6zKaLtRJ2r4",
    authDomain: "smart-parking-system-9783a.firebaseapp.com",
    projectId: "smart-parking-system-9783a",
    storageBucket: "smart-parking-system-9783a.appspot.com",
    messagingSenderId: "424595332005",
    appId: "1:424595332005:web:4dcaccfa65c711db06664c"
};

firebase.initializeApp(firebaseConfig);

const db = firebase.firestore();
const auth = firebase.auth();




// =======================
// ADD PARKING
// =======================
function addParking(){

firebase.auth().onAuthStateChanged((user)=>{

if(!user){
alert("Please login first ❗");
return;
}

const location = document.getElementById("location").value;
const address = document.getElementById("address").value;
const bikePrice = document.getElementById("bikePrice").value;
const carPrice = document.getElementById("carPrice").value;
const totalSlots = document.getElementById("totalSlots").value;
const ownerName = document.getElementById("ownerName").value;
const phone = document.getElementById("phone").value;

if(!location || !address || !totalSlots){
alert("Fill all details ❗");
return;
}

db.collection("parking_slots").add({

location,
address,
phone,
ownerName,

pricing: {
bike: Number(bikePrice),
car: Number(carPrice)
},

totalSlots: Number(totalSlots),
availableSlots: Number(totalSlots),
occupiedSlots: 0,
ownerId: user.uid

})
.then(()=>{
alert("Parking Added ✅");
})
.catch((error)=>{
alert(error.message);
});

});

}

    
    
    // -------------------------------
    // LOAD PARKING SLOTS
    // -------------------------------
    
function loadMyParking() {

const list = document.getElementById("parkingList");
const search = document.getElementById("searchArea")?.value.toLowerCase() || "";

list.innerHTML = "<h5 class='text-white text-center'>Loading...</h5>";

// ✅ FIX: Use currentUser instead of listener
const user = firebase.auth().currentUser;

if (!user) {
    list.innerHTML = "<h5 class='text-white text-center'>Please login first ❗</h5>";
    return;
}

db.collection("parking_slots")
.where("ownerId", "==", user.uid)
.get()
.then((snapshot) => {

    list.innerHTML = "";

    if (snapshot.empty) {
        list.innerHTML = `
        <div class="text-center text-white">
        <h5>No parking slots added yet 😔</h5>
        </div>
        `;
        return;
    }

    let hasResults = false;

    snapshot.forEach((doc) => {

        const data = doc.data();

        // 🔍 SEARCH FILTER
        const location = data.location?.toLowerCase() || "";
        const address = data.address?.toLowerCase() || "";

        if (search && !location.startsWith(search) && !address.includes(search)) {
            return;
        }

        // skip invalid docs
        if (!data.pricing) {
            console.warn("Skipping invalid doc:", doc.id);
            return;
        }

        hasResults = true;

        // SAFE access
        const bike = data.pricing?.bike ?? "N/A";
        const car = data.pricing?.car ?? "N/A";

        list.innerHTML += `
        <div class="col-md-4">
        <div class="card p-3 shadow text-center d-flex flex-column h-100">

        <div>
        <h5>📍 ${data.location || "No location"}</h5>
        <p>📌 ${data.address || "No address"}</p>

        <p><b>Bike:</b> ₹${bike}/hr</p>
        <p><b>Car:</b> ₹${car}/hr</p>

        <p><b>Total Slots:</b> ${data.totalSlots || 0}</p>
        <p><b>Available:</b> ${data.availableSlots || 0}</p>
        </div>

        <div class="mt-auto">
        <button class="btn btn-warning w-100 mt-2"
        onclick="editParking('${doc.id}')">Edit</button>

        <button class="btn btn-danger w-100 mt-2"
        onclick="deleteParking('${doc.id}')">Delete</button>
        </div>

        </div>
        </div>
        `;
    });

    // ✅ FIX: check AFTER loop
    if (!hasResults) {
        list.innerHTML = `
        <div class="text-center text-white">
        <h5>No matching parking found ❌</h5>
        </div>
        `;
    }

})
.catch((error) => {
    console.error(error);
    list.innerHTML = `<h5 class="text-white text-center">Error loading ❌</h5>`;
});

}
    
    
    // -------------------------------
    // BOOK SLOT
    // -------------------------------
    async function bookSlot(docId){

  const user = firebase.auth().currentUser;

  if(!user){
    alert("Login required ❗");
    return;
  }

  const vehicle =
  document.getElementById(`vehicle-${docId}`).value;

  const plate =
  document.getElementById(`plate-${docId}`).value.trim().toUpperCase();

  const bookingDate =
  document.getElementById(`date-${docId}`).value;

  const bookingTime =
  document.getElementById(`time-${docId}`).value;

  // VALIDATIONS
  if(!vehicle || !plate || !bookingDate || !bookingTime){

    alert("Fill all details ❗");
    return;

  }

  // NUMBER PLATE VALIDATION
  const plateRegex =
  /^[A-Z]{2}[\s-]?[0-9]{2}[\s-]?[A-Z]{1,2}[\s-]?[0-9]{4}$/i;

  if(!plateRegex.test(plate)){

    alert("Invalid vehicle number plate ❌");
    return;

  }

  // DATE VALIDATION
  const selectedDateTime =
  new Date(`${bookingDate}T${bookingTime}`);

  const now = new Date();

  if(selectedDateTime < now){

    alert("Cannot select past date/time ❌");
    return;

  }

  const parkingRef =
  db.collection("parking_slots").doc(docId);

  const docSnap =
  await parkingRef.get();

  const data = docSnap.data();

  if(data.availableSlots <= 0){

    alert("No slots available ❌");
    return;

  }

  let price =
  Number(data.pricing[vehicle]);

  // LOYALTY DISCOUNT
  const previousBookings =
  await db.collection("bookings")
  .where("userId", "==", user.uid)
  .get();

  let discount = 0;

  if(previousBookings.size >= 3){

    if(vehicle === "bike"){
      discount = 5;
    }

    if(vehicle === "car"){
      discount = 10;
    }

  }

  const finalPrice = Math.max(price - discount, 0);

  // PAYMENT
  const confirmPay =
  confirm(
    `Booking Amount: ₹${price}
Discount: ₹${discount}
Final Amount: ₹${finalPrice}

Proceed payment?`
  );

  if(!confirmPay){

    alert("Payment cancelled ❌");
    return;

  }

  alert("Processing payment... 💳");

  await new Promise(res => setTimeout(res, 1500));

  alert("Payment successful ✅");

  const otp =
  Math.floor(1000 + Math.random() * 9000);

  // SAVE BOOKING
  await db.collection("bookings").add({

    location: data.location,
    address: data.address,

    vehicle: vehicle,

    plateNumber: plate,

    bookingDate: bookingDate,
    bookingTime: bookingTime,

    otp: otp,

    price: finalPrice,
    originalPrice: price,
    discount: discount,

    createdAt: new Date(),

    status: "active",

    paymentStatus: "paid",

    paymentId: "PAY" + Date.now(),

    parkingId: docId,

    userId: user.uid,
    userEmail: user.email

  });

  // UPDATE SLOTS
  await parkingRef.update({

    availableSlots: data.availableSlots - 1,

    occupiedSlots: data.occupiedSlots + 1

  });

  alert("Booking confirmed 🎉");

  window.location.href = "my-bookings.html";

}
// async function bookSlot(docId){

//   const vehicle = document.getElementById(`vehicle-${docId}`).value;
//   const plate = document.getElementById(`plate-${docId}`).value;
//   const time = document.getElementById(`time-${docId}`).value;

//   if(!vehicle || !plate || !time){
//     alert("Fill all details ❗");
//     return;
//   }

//   const parkingRef = db.collection("parking_slots").doc(docId);
//   const docSnap = await parkingRef.get();
//   const data = docSnap.data();

//   if(data.availableSlots <= 0){
//     alert("No slots available ❌");
//     return;
//   }

//   const price = data.pricing[vehicle];

//   // 💳 DEMO PAYMENT
//   const confirmPay = confirm(`Pay ₹${price} to book this slot?`);

//   if(!confirmPay){
//     alert("Payment cancelled ❌");
//     return;
//   }

//   alert("Processing payment... 💳");

//   // simulate delay
//   await new Promise(res => setTimeout(res, 1500));

//   alert("Payment successful ✅");

//   const otp = Math.floor(1000 + Math.random() * 9000);

//   // ✅ SAVE BOOKING AFTER PAYMENT
//   await db.collection("bookings").add({
//     location: data.location,
//     address: data.address,
//     vehicle: vehicle,
//     plateNumber: plate,
//     bookingTime: time,
//     otp: otp,
//     price: price,
//     createdAt: new Date(),
//     status: "active",

//     // 💳 PAYMENT FIELDS
//     paymentStatus: "paid",
//     paymentId: "PAY" + Date.now(),

//     parkingId: docId,
//     userId: firebase.auth().currentUser.uid 
//   });

//   // update slots
//   await parkingRef.update({
//     availableSlots: data.availableSlots - 1,
//     occupiedSlots: data.occupiedSlots + 1
//   });

//   alert("Booking confirmed 🎉");

//   window.location.href = "my-bookings.html";
// }

async function downloadReceiptFromId(id){

  const docSnap = await db.collection("bookings").doc(id).get();

  if(!docSnap.exists){
    alert("Booking not found ❌");
    return;
  }

  const data = docSnap.data();

  downloadReceipt(data);
}

// =======================================
// PREMIUM PDF RECEIPT
// =======================================
async function downloadReceiptFromId(bookingId){

try{

const bookingDoc =
await db.collection("bookings")
.doc(bookingId)
.get();

if(!bookingDoc.exists){

alert("Booking not found");
return;

}

const data = bookingDoc.data();

const { jsPDF } = window.jspdf;

const doc = new jsPDF();


// ================= HEADER =================
doc.setFillColor(13,110,253);
doc.rect(0,0,210,30,"F");

doc.setTextColor(255,255,255);
doc.setFontSize(20);
doc.text("SMART PARKING RECEIPT", 105, 18, null, null, "center");


// ================= BODY =================
doc.setTextColor(0,0,0);

doc.setFontSize(12);

let y = 45;

function row(label, value){

doc.setFont(undefined, "bold");
doc.text(label, 20, y);

doc.setFont(undefined, "normal");
doc.text(String(value || "N/A"), 80, y);

y += 10;

}

row("Booking ID:", bookingId);
row("Location:", data.location);
row("Vehicle:", data.vehicle?.toUpperCase());
row("Plate Number:", data.plateNumber);
row("Arrival Date:", data.bookingDate);
row("Arrival Time:", data.bookingTime);
row("Amount Paid:", `Rs. ${data.price}/hr`);
row("Status:", data.status?.toUpperCase());
row("OTP:", data.otp);

if(data.createdAt){

row(
"Booked On:",
data.createdAt.toDate().toLocaleString()
);

}


// ================= FOOTER =================
doc.setDrawColor(200);
doc.line(20, y+5, 190, y+5);

doc.setFontSize(11);

doc.text(
"Thank you for using Smart Parking System",
105,
y + 18,
null,
null,
"center"
);

doc.text(
"Safe Parking | Smart Cities | Digital India",
105,
y + 26,
null,
null,
"center"
);


// ================= SAVE =================
doc.save(`Parking_Receipt_${bookingId}.pdf`);

}catch(error){

console.error(error);

alert("Receipt download failed");

}

}

function bookFromCard(event, docId){

  event.stopPropagation();

  const vehicle = document.getElementById(`vehicle-${docId}`).value;
  const plate = document.getElementById(`plate-${docId}`).value;
const time = document.getElementById(`time-${docId}`).value;
const date =document.getElementById(`date-${docId}`).value;
if(!vehicle || !plate || !date || !time){
  alert("Please fill all details ❗");
  return;
}

  bookSlot(docId);
}




// =======================
// REGISTER FUNCTION
// =======================
async function registerUser(){

  let name = document.getElementById("name").value.trim();
  let email = document.getElementById("email").value.trim();
  let password = document.getElementById("password").value;
  let role = document.getElementById("role").value;

  if(!name || !email || !password){
    alert("Please fill all fields ❗");
    return;
  }

  try{

    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    const user = userCredential.user;

    // ✅ Create Firestore user
    await db.collection("users").doc(user.uid).set({
      name: name,
      email: email,
      role: role
    });

    alert("Registration successful ✅");
    window.location.href = "login.html";

  } catch(error){

    console.error(error);

    if(error.code === "auth/email-already-in-use"){
      alert("Email already registered ❗ Please login.");
    } 
    else if(error.code === "auth/weak-password"){
      alert("Password should be at least 6 characters ❗");
    } 
    else if(error.code === "auth/invalid-email"){
      alert("Invalid email format ❗");
    } 
    else {
      alert(error.message);
    }

  }

}


async function loginUser(){

  let email = document.getElementById("loginEmail").value.trim();
  let password = document.getElementById("loginPassword").value;

  if(!email || !password){
    alert("Enter email & password ❗");
    return;
  }

  try{

    const userCredential = await auth.signInWithEmailAndPassword(email, password);
    const user = userCredential.user;

    let docRef = db.collection("users").doc(user.uid);
    let doc = await docRef.get();

    if(!doc.exists){
      alert("User not found ❗");
      return;
    }

    const role = doc.data().role;

    // 🔐 detect admin login
    const params = new URLSearchParams(window.location.search);
    const isAdminLogin = params.get("admin") === "true";

    // ❌ block non-admin
    if(isAdminLogin && role !== "admin"){
      alert("You are not admin ❌");
      return;
    }

    // 🔀 redirect
    if(role === "admin"){
      window.location.href = "admin.html";
    }
    else if(role === "owner"){
      window.location.href = "dashboard.html";
    }
    else{
      window.location.href = "dashboard.html";
    }

  }catch(error){
    alert(error.message);
  }
}

// =======================
// LOGIN FUNCTION (FIXED)
// =======================
// function loginUser(){

//     console.log("Login clicked");

//     let email = document.getElementById("loginEmail").value;
//     let password = document.getElementById("loginPassword").value;

//     if(!email || !password){
//         alert("Enter email & password ❗");
//         return;
//     }

//     auth.signInWithEmailAndPassword(email, password)

//     .then((userCredential)=>{

//         let user = userCredential.user;

//         return db.collection("users").doc(user.uid).get();

//     })

//     .then((doc)=>{

//         if(!doc.exists){
//             alert("User not found ❗");
//             return;
//         }

//         let role = doc.data().role;

//         if(role === "admin"){
//             window.location.href = "admin.html";
//         } else {
//             window.location.href = "dashboard.html";
//         }

//     })

//     .catch((error)=>{
//         alert(error.message);
//         console.error(error);
//     });

// }

    // -------------------------------
    // booking history
    // -------------------------------
function formatTime(time){
    if(!time) return "N/A";

    let [hour, minute] = time.split(":");
    hour = parseInt(hour);

    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12 || 12;

    return `${hour}:${minute} ${ampm}`;
}

function loadBookings() {

  const activeList = document.getElementById("activeBookings");
  const historyList = document.getElementById("historyBookings");

  activeList.innerHTML = "";
  historyList.innerHTML = "";

  firebase.auth().onAuthStateChanged((user) => {

    if (!user) {
      activeList.innerHTML =
      "<h5 class='text-white text-center'>Please login ❗</h5>";
      return;
    }

    db.collection("bookings")
      .where("userId", "==", user.uid)
      .onSnapshot(async (snapshot) => {

        activeList.innerHTML = "";
        historyList.innerHTML = "";

        if (snapshot.empty) {
          activeList.innerHTML =
          "<h5 class='text-white text-center'>No bookings yet 😔</h5>";
          return;
        }

        function formatTime(time) {

          if(!time) return "N/A";

          let [hour, minute] = time.split(":");

          hour = parseInt(hour);

          const ampm = hour >= 12 ? "PM" : "AM";

          hour = hour % 12 || 12;

          return `${hour}:${minute} ${ampm}`;

        }

        for (const doc of snapshot.docs) {

          const data = doc.data();

          let ownerName = "N/A";
          let phone = "N/A";
          let address = "No address available";

          // 🔥 GET PARKING DETAILS
          if (data.parkingId) {

            try {

              const parkingDoc =
              await db.collection("parking_slots")
              .doc(data.parkingId)
              .get();

              if (parkingDoc.exists) {

                const parking = parkingDoc.data();

                ownerName = parking.ownerName || "N/A";
                phone = parking.phone || "N/A";
                address = parking.address || address;

              }

            } catch (err) {

              console.error("Parking fetch error:", err);

            }

          }

          // 🔥 BOOKING CARD
          const bookingDiv = document.createElement("div");

          bookingDiv.style.background = "#ffffff";
          bookingDiv.style.color = "#000";
          bookingDiv.style.borderRadius = "15px";
          bookingDiv.style.padding = "20px";
          bookingDiv.style.width = "320px";
          bookingDiv.style.boxShadow =
          "0 10px 25px rgba(0,0,0,0.15)";
          bookingDiv.style.marginBottom = "20px";

          bookingDiv.innerHTML = `

<h5 class="mb-2">
📍 ${data.location || "Unknown Location"}
</h5>

<p>
<b>👤 Owner:</b> ${ownerName}
</p>

<p>
<b>📞 Phone:</b> ${phone}
</p>

${phone !== "N/A" ? `
<a href="tel:${phone}"
class="btn btn-outline-primary w-100 mb-2">

Call Owner

</a>
` : ""}

<p class="text-muted small mb-3">
📌 ${address}
</p>

<div class="d-flex justify-content-between">

<span>
<b>Vehicle:</b>
${data.vehicle?.toUpperCase() || "N/A"}
</span>

<span>
<b>₹${data.price || 0}</b>/hr
</span>

</div>

<p class="mt-2">
<b>Plate:</b>
${data.plateNumber || "N/A"}
</p>

<hr>

<p>
<b>Status:</b>

<span class="badge
${data.status === "used"
? "bg-danger"
: "bg-success"}">

${data.status?.toUpperCase()}

</span>

</p>

<p>
<b>Arrival Date:</b>
${data.bookingDate || "N/A"}
</p>

<p>
<b>Slot Time:</b>
${formatTime(data.bookingTime)}
</p>

<p style="color:#0d6efd;font-weight:bold;">
OTP: ${data.otp || "----"}
</p>

<p class="text-muted small">
🕒
${data.createdAt
? data.createdAt.toDate().toLocaleString()
: "N/A"}
</p>

<button
class="btn btn-info w-100 mt-2 mb-3"
onclick="downloadReceiptFromId('${doc.id}')">

Download Receipt 🧾

</button>

<div id="qr-${doc.id}"
class="text-center mb-3"></div>

${data.status === "active" ? `

<!-- ACTIVE -->

<textarea
id="complaint-${doc.id}"
class="form-control mt-2"
placeholder="Facing any issue? Raise complaint..."></textarea>

<button
class="btn btn-warning w-100 mt-2"
onclick="submitComplaint('${doc.id}')">

Raise Complaint

</button>

<div id="complaintReplies-${doc.id}"
class="mt-2"></div>

<button
class="btn btn-danger w-100 mt-2"
onclick="cancelBooking('${doc.id}', '${data.parkingId}')">

Cancel Booking

</button>

` : `

<!-- COMPLETED -->

<textarea
id="complaint-${doc.id}"
class="form-control mt-2"
placeholder="Any issue? Let us know..."></textarea>

<button
class="btn btn-warning w-100 mt-2"
onclick="submitComplaint('${doc.id}')">

Raise Complaint

</button>

<div id="complaintReplies-${doc.id}"
class="mt-2"></div>

<select
id="rating-${doc.id}"
class="form-select mt-2">

<option value="">Rate</option>
<option value="1">⭐</option>
<option value="2">⭐⭐</option>
<option value="3">⭐⭐⭐</option>
<option value="4">⭐⭐⭐⭐</option>
<option value="5">⭐⭐⭐⭐⭐</option>

</select>

<input
type="text"
id="review-${doc.id}"
class="form-control mt-2"
placeholder="Write your review...">

<button
class="btn btn-success w-100 mt-2"
onclick="submitReview('${doc.id}', '${data.parkingId}')">

Submit Review

</button>

<button
class="btn btn-secondary w-100 mt-2"
disabled>

Completed

</button>

`}

`;

          // 🔥 APPEND CARD
          if (data.status === "active") {

            activeList.appendChild(bookingDiv);

          } else {

            historyList.appendChild(bookingDiv);

          }

          // 🔥 LOAD COMPLAINT REPLIES
          db.collection("complaints")
          .where("bookingId", "==", doc.id)
          .onSnapshot((complaintSnap)=>{

            let html = "";

            complaintSnap.forEach((cDoc)=>{

              const complaint = cDoc.data();

              html += `

<div class="border rounded p-2 mt-2 bg-light">

<p class="mb-1">
<b>Complaint:</b>
${complaint.text}
</p>

${complaint.ownerReply ? `

<div class="alert alert-primary py-2 mt-2 mb-1">

<b>Owner Reply:</b><br>

${complaint.ownerReply}

</div>

` : ""}

${complaint.adminReply ? `

<div class="alert alert-success py-2 mt-2 mb-1">

<b>Admin Reply:</b><br>

${complaint.adminReply}

</div>

` : ""}

</div>

`;

            });

            document.getElementById(
            `complaintReplies-${doc.id}`
            ).innerHTML = html;

          });

          // 🔥 QR CODE
          const baseURL = window.location.origin;

          new QRCode(
            document.getElementById(`qr-${doc.id}`),
            {
              text: `${baseURL}/verify.html?id=${doc.id}`,
              width: 100,
              height: 100
            }
          );

        }

        // 🔥 HISTORY EMPTY
        if (historyList.innerHTML === "") {

          historyList.innerHTML =
          "<h6 class='text-white text-center'>No history yet</h6>";

        }

      });

  });

}

// -------------------------------
//  Dashboard
// -------------------------------

function loadDashboard(){

auth.onAuthStateChanged((user)=>{

if(user){

db.collection("users").doc(user.uid).get()
.then((doc)=>{

let role = doc.data().role;

if(role == "owner"){

document.getElementById("ownerSection").style.display="block";

document.getElementById("userSection").style.display="none";


// 🔥 LOAD OWNER DATA
loadOwnerStats();

loadMyParking();

loadOwnerComplaints();

loadComplaints();

loadReviews();

}

else{

document.getElementById("userSection").style.display="block";

document.getElementById("ownerSection").style.display="none";

}

});

}

});

}

// -------------------------------
//  Logout function
// -------------------------------
function logoutUser(){

auth.signOut().then(()=>{

window.location.href="login.html";

});

}




// -------------------------------
//  parking slot
// -------------------------------


function loadSlotStatus(){

db.collection("parking").doc("whitefield").get().then((doc)=>{

const data = doc.data();

document.getElementById("slotStatus").innerHTML =
`Available Slots: ${data.availableSlots} / ${data.totalSlots}`;

});

}

// -------------------------------
//  service-worker
// -------------------------------
if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js")
    .then(() => console.log("Service Worker Registered"));
}


// -------------------------------
//  slot info
// -------------------------------

function loadSlotInfo(){

db.collection("parking").doc("whitefield").get().then((doc)=>{

const data = doc.data();

document.getElementById("slotInfo").innerHTML =
`Available: ${data.availableSlots} / ${data.totalSlots}`;

});

}


// -------------------------------
//  profile
// -------------------------------

function updateProfile(){

  const user = firebase.auth().currentUser;
  const name = document.getElementById("name").value;

  if(!user){
    alert("Not logged in ❌");
    return;
  }

  if(!name){
    alert("Enter name ❗");
    return;
  }

  db.collection("users").doc(user.uid).set({
    name: name,
    email: user.email
  }, { merge: true })   // 🔥 CRITICAL FIX

  .then(()=>{
    alert("Profile updated ✅");
    loadProfile();
  });

}

// -------------------------------
//  load user name 
// -------------------------------
function loadUserName(){

  firebase.auth().onAuthStateChanged((user)=>{

    if(!user) return;

    db.collection("users").doc(user.uid).get()
    .then((doc)=>{

      const data = doc.exists ? doc.data() : {};

      const name = data.name || "User";

      document.getElementById("welcomeText").innerText =
        "👋 Welcome, " + name;

    });

  });

}


// -------------------------------
//  owner states
// -------------------------------
function loadOwnerStats(){

firebase.auth().onAuthStateChanged((user)=>{

if(!user) return;

// STEP 1 — Get owner's parking
db.collection("parking_slots")
.where("ownerId", "==", user.uid)
.get()
.then((snapshot)=>{

let totalSlots = 0;
let parkingIds = [];

// collect slots + parking ids
snapshot.forEach((doc)=>{

const data = doc.data();

totalSlots += data.totalSlots || 0;
parkingIds.push(doc.id);

});

// show total slots
document.getElementById("ownerSlots").innerText =
totalSlots + " Slots";


// STEP 2 — Process bookings
db.collection("bookings").get().then((bookingSnap)=>{

let totalBookings = 0;
let activeBookings = 0;
let completedBookings = 0;
let revenue = 0;
let todayRevenue = 0;

bookingSnap.forEach((doc)=>{

const data = doc.data();

// only this owner's parking
if(parkingIds.includes(data.parkingId)){

  totalBookings++;

  if(data.status === "active"){
    activeBookings++;
  }
  

  if(data.status === "used"){
    completedBookings++;

    // 💰 revenue only from completed bookings
    revenue += data.price || 0;
  }
  const today = new Date().toDateString();

if(data.createdAt){
  const bookingDate = data.createdAt.toDate().toDateString();

  if(bookingDate === today){
    todayRevenue += data.price || 0;
  }
}
let occupancy = 0;

if(totalSlots > 0){
  occupancy = ((activeBookings / totalSlots) * 100).toFixed(0);
}

}

});

// update UI
document.getElementById("ownerBookings").innerText =
totalBookings + " Bookings";

// OPTIONAL extra stats (if you add UI)
if(document.getElementById("ownerActive")){
  document.getElementById("ownerActive").innerText =
    activeBookings + " Active";
}

if(document.getElementById("ownerCompleted")){
  document.getElementById("ownerCompleted").innerText =
    completedBookings + " Completed";
}

// 💰 revenue
if(document.getElementById("ownerRevenue")){
  document.getElementById("ownerRevenue").innerText =
    "₹" + revenue;
}

});

});

});

}


// -------------------------------
//  delete parking ownerside
// -------------------------------
function deleteParking(id){

if(!confirm("Are you sure you want to delete this parking?")) return;

db.collection("parking_slots").doc(id).delete().then(()=>{

alert("Deleted successfully ❌");

loadMyParking();

});

}


// -------------------------------
//  edit parking
// -------------------------------

function editParking(id){

db.collection("parking_slots").doc(id).get().then((doc)=>{

const data = doc.data();

// ask user for new values
const newLocation = prompt("Edit Location:", data.location);
const newAddress = prompt("Edit Address:", data.address);

const newBike = prompt("Bike Price:", data.pricing.bike);
const newCar = prompt("Car Price:", data.pricing.car);

if(!newLocation || !newAddress){
alert("Cancelled ❌");
return;
}

// update Firestore
db.collection("parking_slots").doc(id).update({

location: newLocation,
address: newAddress,

pricing: {
bike: Number(newBike),
car: Number(newCar),
}

}).then(()=>{

alert("Updated successfully ✅");

// reload UI
loadMyParking();

});

});

}



// -------------------------------
//  load all parking
// -------------------------------
function loadAllParking(){

  const list = document.getElementById("parkingList");
  const search = document.getElementById("searchArea")?.value.toLowerCase() || "";
  const vehicleFilter = document.getElementById("filterVehicle")?.value;
  const availabilityFilter = document.getElementById("filterAvailability")?.value;

  list.innerHTML = "<h5 class='text-white text-center'>Loading...</h5>";

  let bestParking = null;

  db.collection("parking_slots").get().then((snapshot)=>{

    list.innerHTML = "";

    if(snapshot.empty){
      list.innerHTML = "<h5 class='text-white text-center'>No parking found ❌</h5>";
      return;
    }

    let hasResults = false;

    snapshot.forEach((doc)=>{

      const data = doc.data();

      const location = data.location?.toLowerCase() || "";
      const address = data.address?.toLowerCase() || "";

      // 🔍 Search filter
      if(search && !location.includes(search) && !address.includes(search)){
        return;
      }

      // 🚗 Vehicle filter
      if(vehicleFilter && !data.pricing?.[vehicleFilter]){
        return;
      }

      // 🟢 Availability filter
      if(availabilityFilter === "available" && data.availableSlots <= 0){
        return;
      }

      hasResults = true;

      const bike = data.pricing?.bike ?? "N/A";
      const car = data.pricing?.car ?? "N/A";

      // 🧠 Best parking logic (simple)
      if(!bestParking && data.availableSlots > 0){
        bestParking = data;
      }

      list.innerHTML += `
      <div class="col-md-4">
        <div class="card p-3 shadow text-center d-flex flex-column h-100">

          <div>
            <h5>📍 ${data.location}</h5>
            <p>📌 ${data.address}</p>
            <p>👤 ${data.ownerName || "Owner"}</p>

            <p><b>Bike:</b> ₹${bike}/hr</p>
            <p><b>Car:</b> ₹${car}/hr</p>

            <p>
              <b>Available:</b> 
              ${data.availableSlots > 0 
                ? `<span class="text-success">${data.availableSlots}</span>` 
                : `<span class="text-danger">Full</span>`}
            </p>
          </div>

          <div class="mt-auto">
            <select id="vehicle-${doc.id}" class="form-select mt-2">
              <option value="">Select Vehicle</option>
              <option value="bike">Bike</option>
              <option value="car">Car</option>
            </select>

            <input type="text" 
id="plate-${doc.id}" 
class="form-control mt-2"
placeholder="KA 53 MN 5654">

<input type="date" 
id="date-${doc.id}" 
class="form-control mt-2">

<input type="time" 
id="time-${doc.id}" 
class="form-control mt-2">

            <button class="btn btn-success w-100 mt-2"
              onclick="bookSlot('${doc.id}')"
              ${data.availableSlots <= 0 ? "disabled" : ""}>
              ${data.availableSlots <= 0 ? "Full" : "Book Now"}
            </button>
          </div>

        </div>
      </div>
      `;

    });

    // ❌ No results
    if(!hasResults){
      list.innerHTML = "<h5 class='text-white text-center'>No matching parking ❌</h5>";
    }

    // 🚀 Recommendation display
    if(bestParking){
      document.getElementById("topRecommendation").innerText =
        `📍 ${bestParking.location} • 🟢 ${bestParking.availableSlots} slots • 💰 ₹${bestParking.pricing?.car || 0}/hr`;
    } else {
      document.getElementById("topRecommendation").innerText =
        "❌ No recommended parking available";
    }

  })
  .catch((error)=>{
    console.error(error);
    list.innerHTML = "<h5 class='text-white text-center'>Error loading ❌</h5>";
  });

}


// -------------------------------
//  cancel booking
// -------------------------------

function cancelBooking(bookingId, parkingId){

if(!confirm("Cancel this booking?")) return;

// STEP 1: get booking
db.collection("bookings").doc(bookingId).get().then((doc)=>{

const data = doc.data();

// STEP 2: update parking slots
db.collection("parking_slots").doc(parkingId).get().then((pDoc)=>{

const p = pDoc.data();

const ref = db.collection("parking_slots").doc(parkingId);

db.runTransaction(async (transaction) => {
  const doc = await transaction.get(ref);
  const data = doc.data();

  transaction.update(ref, {
    availableSlots: data.availableSlots + 1,
    occupiedSlots: data.occupiedSlots - 1
  });
});

});

// STEP 3: delete booking
db.collection("bookings").doc(bookingId).delete().then(()=>{

alert("Booking cancelled ❌");
loadBookings(); // refresh UI

});

});

}


function loadOwnerComplaints(){

const container =
document.getElementById("ownerComplaintsList");

if(!container) return;

container.innerHTML = "Loading...";

// ✅ FIXED AUTH
firebase.auth().onAuthStateChanged(async (user)=>{

if(!user){
container.innerHTML = "Login required";
return;
}

try{

// 🔥 GET OWNER PARKINGS
const parkingSnapshot =
await db.collection("parking_slots")
.where("ownerId", "==", user.uid)
.get();

let parkingIds = [];

parkingSnapshot.forEach(doc => {
parkingIds.push(doc.id);
});

if(parkingIds.length === 0){

container.innerHTML =
"No complaints found";

return;

}

// 🔥 REALTIME LISTENER
db.collection("complaints")
.orderBy("time", "desc")
.onSnapshot((complaintSnapshot)=>{

container.innerHTML = "";

let found = false;

complaintSnapshot.forEach(doc => {

const data = doc.data();

if(parkingIds.includes(data.parkingId)){

found = true;

container.innerHTML += `

<div class="border rounded p-3 mb-3 bg-light">

<p>
<b>User:</b>
${data.userEmail}
</p>

<p>
<b>Complaint:</b>
${data.text}
</p>

${
data.ownerReply
?

`<div class="alert alert-success py-2">
<b>Your Reply:</b><br>
${data.ownerReply}
</div>`

:

`
<textarea
id="ownerReply-${doc.id}"
class="form-control mb-2"
placeholder="Reply to customer..."></textarea>

<button
class="btn btn-primary"
onclick="replyComplaintOwner('${doc.id}')">

Send Reply

</button>
`
}

${
data.adminReply
?

`<div class="alert alert-warning py-2 mt-2">
<b>Admin Reply:</b><br>
${data.adminReply}
</div>`

:

""
}

</div>

`;

}

});

if(!found){

container.innerHTML =
"No complaints found";

}

});

}catch(error){

console.error(error);

container.innerHTML =
"Error loading complaints";

}

});

}



async function replyComplaintOwner(id){

const text =
document.getElementById(`ownerReply-${id}`).value;

if(!text){
alert("Enter reply ❗");
return;
}

try{

await db.collection("complaints")
.doc(id)
.update({

ownerReply: text,
ownerReplyTime: new Date()

});

alert("Reply sent ✅");

loadOwnerComplaints();

}catch(error){

console.error(error);

alert(error.message);

}

}

// -------------------------------
//  submit complaint
// -------------------------------
async function submitComplaint(bookingId){

const user = firebase.auth().currentUser;

const text =
document.getElementById(`complaint-${bookingId}`).value;

if(!text){
alert("Enter complaint ❗");
return;
}

try{

// 🔥 GET BOOKING
const bookingDoc = await db.collection("bookings")
.doc(bookingId)
.get();

if(!bookingDoc.exists){
alert("Booking not found ❌");
return;
}

const booking = bookingDoc.data();

await db.collection("complaints").add({

bookingId: bookingId,

parkingId: booking.parkingId || "",

userId: user.uid,
userEmail: user.email,

text: text,

ownerReply: "",
adminReply: "",

time: new Date(),

status: "open"

});

alert("Complaint submitted ✅");

document.getElementById(`complaint-${bookingId}`).value = "";

}catch(error){

console.error(error);
alert(error.message);

}

}
// function submitComplaint(bookingId){

// const user = firebase.auth().currentUser;
// const text = document.getElementById(`complaint-${bookingId}`).value;

// if(!text){
// alert("Enter complaint ❗");
// return;
// }

// db.collection("complaints").add({
// bookingId: bookingId,
// userId: user.uid,
// userEmail: user.email,
// text: text,
// time: new Date(),
// status: "open"
// }).then(()=>{
// alert("Complaint submitted ✅");
// });
// }


// -------------------------------
//  submit review
// -------------------------------

function submitReview(bookingId, parkingId){

const user = firebase.auth().currentUser;

const rating = document.getElementById(`rating-${bookingId}`).value;
const review = document.getElementById(`review-${bookingId}`).value;

if(!rating){
alert("Select rating ❗");
return;
}

db.collection("reviews").add({
bookingId: bookingId,
parkingId: parkingId,
userId: user.uid,
userEmail: user.email,
rating: Number(rating),
review: review,
time: new Date()
}).then(()=>{
alert("Review submitted ✅");
});
}


// -------------------------------
//  load complaint
// -------------------------------

// -------------------------------
// LOAD OWNER-SPECIFIC COMPLAINTS
// -------------------------------
async function loadComplaints(){

const list = document.getElementById("complaintsList");

if(!list) return;

list.innerHTML = "Loading...";

const user = firebase.auth().currentUser;

if(!user){
list.innerHTML = "Login required";
return;
}

try{

// GET OWNER PARKINGS
const parkingSnap =
await db.collection("parking_slots")
.where("ownerId", "==", user.uid)
.get();

let parkingIds = [];

parkingSnap.forEach((doc)=>{
parkingIds.push(doc.id);
});

if(parkingIds.length === 0){
list.innerHTML = "No complaints";
return;
}

// REALTIME
db.collection("complaints")
.orderBy("time","desc")
.onSnapshot((snapshot)=>{

list.innerHTML = "";

let found = false;

snapshot.forEach((doc)=>{

const data = doc.data();

if(parkingIds.includes(data.parkingId)){

found = true;

const div = document.createElement("div");

div.className =
"border p-2 mb-2 rounded";

div.innerHTML = `
<p><b>Issue:</b> ${data.text}</p>

<button
class="btn btn-sm btn-primary"
onclick="viewComplaint('${data.userEmail}', '${data.text}')">

View Details

</button>
`;

list.appendChild(div);

}

});

if(!found){
list.innerHTML = "No complaints";
}

});

}catch(error){

console.error(error);

list.innerHTML = "Error loading complaints";

}

}


// -------------------------------
// LOAD OWNER-SPECIFIC REVIEWS
// -------------------------------
async function loadReviews(){

const list = document.getElementById("reviewsList");

if(!list) return;

list.innerHTML = "Loading...";

const user = firebase.auth().currentUser;

if(!user){
list.innerHTML = "Login required";
return;
}

try{

// GET OWNER PARKINGS
const parkingSnap =
await db.collection("parking_slots")
.where("ownerId", "==", user.uid)
.get();

let parkingIds = [];

parkingSnap.forEach((doc)=>{
parkingIds.push(doc.id);
});

if(parkingIds.length === 0){
list.innerHTML = "No reviews";
return;
}

// REALTIME
db.collection("reviews")
.orderBy("time","desc")
.onSnapshot((snapshot)=>{

list.innerHTML = "";

let found = false;

snapshot.forEach((doc)=>{

const data = doc.data();

if(parkingIds.includes(data.parkingId)){

found = true;

const div = document.createElement("div");

div.className =
"border p-2 mb-2 rounded";

div.innerHTML = `
<p>⭐ ${data.rating}</p>

<button
class="btn btn-sm btn-success"
onclick="viewReview('${data.userEmail}', '${data.review}')">

View Details

</button>
`;

list.appendChild(div);

}

});

if(!found){
list.innerHTML = "No reviews";
}

});

}catch(error){

console.error(error);

list.innerHTML = "Error loading reviews";

}

}

// -------------------------------
//  pop up complaint
// -------------------------------
function viewComplaint(email, text){

alert(
"User: " + email + "\n\n" +
"Issue: " + text
);

}

// -------------------------------
//  pop up for view
// -------------------------------
function viewReview(email, review){

alert(
"User: " + email + "\n\n" +
"Review: " + review
);

}



// -------------------------------
//  Handle slots
// -------------------------------
function handleSlotClick(slotId, isOccupied){

  if(isOccupied){
    alert("Slot already occupied ❌");
    return;
  }

  const confirmBooking = confirm("Do you want to book " + slotId + "?");

  if(!confirmBooking) return;

  // Create booking in Firebase
  db.collection("bookings").add({
    slot: slotId,
    status: "active",
    created_at: new Date()
  }).then(() => {

    alert("Booking created ✅");

    // Refresh dashboard
    loadAdminData();

  });

}



// -------------------------------
//  recommended slot
// -------------------------------
async function recommendSlotUser(){

  const container = document.getElementById("recommendedSlot");

  container.innerHTML = "<p class='text-muted'>Loading parking...</p>";

  try {

    const snapshot = await db.collection("parking_slots").get();

    if(snapshot.empty){
      container.innerHTML = "<p class='text-danger'>No parking found</p>";
      return;
    }

    let parkings = [];

    snapshot.forEach(doc => {
      const data = doc.data();

      if(data.availableSlots > 0){
        parkings.push({
          id: doc.id,
          ...data,
          price: data.pricing?.car || 0
        });
      }
    });

    if(parkings.length === 0){
      container.innerHTML = "<p class='text-danger'>All parking full</p>";
      return;
    }

    // ✅ Sort cheapest first
    parkings.sort((a, b) => a.price - b.price);

    // ✅ Calculate stats
    let totalAvailable = 0;
    let totalPrice = 0;

    parkings.forEach(p => {
      totalAvailable += p.availableSlots || 0;
      totalPrice += p.price || 0;
    });

    const avgPrice = Math.round(totalPrice / parkings.length);

    // ✅ Update dashboard stats
    document.getElementById("liveStatsText").innerText =
      totalAvailable + " parking slots available near you";

    document.getElementById("statAvailable").innerText =
      totalAvailable + " Slots";

    document.getElementById("statNearest").innerText =
      parkings[0].location || "N/A";

    document.getElementById("statPrice").innerText =
      "₹" + avgPrice + "/hr";

    // ✅ Build UI
    let html = `<div class="row g-4 justify-content-center">`;

    parkings.forEach((data, index) => {

      const isBest = index === 0;

      html += `
      <div class="col-md-4">

        <div class="parking-card p-3 h-100">

          <div class="parking-title mb-2">
            Slot ${index + 1} 
            ${isBest ? '<span class="badge bg-warning text-dark ms-2">Top Pick</span>' : ''}
          </div>

          <div class="fw-semibold mb-1">
            ${data.location || "Unknown"}
          </div>

          <div class="parking-sub mb-2">
            ${data.address || "No address available"}
          </div>

          <div class="parking-sub mb-1">
            Owner: ${data.ownerName || "N/A"}
          </div>

          <div class="parking-sub mb-2">
            Phone: ${data.phone || "N/A"}
          </div>

          <div class="d-flex justify-content-between parking-meta mb-3">
            <span>₹${data.price}/hr</span>
            <span class="text-success">${data.availableSlots} slots</span>
          </div>

          <!-- VEHICLE -->
          <select id="vehicle-${data.id}" class="form-select mb-2">
            <option value="">Select Vehicle</option>
            <option value="bike">Bike</option>
            <option value="car">Car</option>
          </select>

          <!-- PLATE -->
          <input type="text" 
id="plate-${data.id}" 
class="form-control mb-2"
placeholder="KA 53 MN 5654">

<input type="date" 
id="date-${data.id}" 
class="form-control mb-2">

<input type="time" 
id="time-${data.id}" 
class="form-control mb-2">

          <!-- BOOK BUTTON -->
          <button class="btn btn-book w-100"
            onclick="bookFromCard(event, '${data.id}')">
            Book Now
          </button>

        </div>

      </div>
      `;

    });

    html += `</div>`;

    container.innerHTML = html;

  } catch(err){
    console.error("Recommendation Error:", err);
    container.innerHTML = "<p class='text-danger'>Error loading parking</p>";
  }

}

// -------------------------------
//  book recommended slot
// -------------------------------
function bookRecommendedSlot(){

  if(!window.bestParking){
    alert("Click Find Best Slot first ❗");
    return;
  }

  const user = firebase.auth().currentUser;

  if(!user){
    alert("Login required ❗");
    return;
  }

  const vehicle = document.getElementById("vehicleType").value;
  const plate = document.getElementById("plateNumber").value;

  if(!vehicle || !plate){
    alert("Enter vehicle and plate number ❗");
    return;
  }

  const parking = window.bestParking;

  const otp = Math.floor(1000 + Math.random() * 9000);

  const price = parking.pricing?.[vehicle] || 0;

  db.collection("bookings").add({

    userId: user.uid,
    userEmail: user.email,

    parkingId: parking.id,
    location: parking.location,
    address: parking.address,

    ownerName: parking.ownerName || "N/A",
    phone: parking.phone || "N/A",

    vehicle: vehicle,
    plateNumber: plate,

    bookingTime: new Date().toTimeString().slice(0,5),

    price: price,

    status: "active",
    createdAt: new Date(),

    otp: otp

  }).then(()=>{

    // 🔄 update slots
    const ref = db.collection("parking_slots").doc(parking.id);

db.runTransaction(async (transaction) => {
  const doc = await transaction.get(ref);
  const data = doc.data();

  transaction.update(ref, {
    availableSlots: data.availableSlots - 1,
    occupiedSlots: data.occupiedSlots + 1
  });
});

    alert("Booking successful ✅");

    // 🚀 REDIRECT (IMPORTANT)
    window.location.href = "my-bookings.html";

  });

}


function loadProfile(){

  const user = firebase.auth().currentUser;

  if(!user) return;

  db.collection("users").doc(user.uid).get()
  .then((doc)=>{

    const data = doc.exists ? doc.data() : {};

    // ✅ Name
    const name = data.name || "User";
    document.getElementById("displayName").innerText = name;

    // ✅ Email
    document.getElementById("userEmail").innerText = user.email;

    // ✅ Input prefill
    document.getElementById("name").value = name;

    // ✅ Avatar
    document.getElementById("profileImage").src =
      "https://cdn-icons-png.flaticon.com/512/847/847969.png";

  });

}

async function loadDashboardStats(){

  let totalAvailable = 0;
  let nearest = "N/A";
  let minPrice = Infinity;
  let totalPrice = 0;
  let count = 0;

  const snapshot = await db.collection("parking_slots").get();

  snapshot.forEach(doc => {
    const data = doc.data();

    totalAvailable += data.availableSlots || 0;

    // fake nearest logic (for now first available)
    if(data.availableSlots > 0 && nearest === "N/A"){
      nearest = data.location;
    }

    // avg price (using car price)
    const price = data.pricing?.car || 0;

    if(price > 0){
      totalPrice += price;
      count++;
    }

    if(price < minPrice && data.availableSlots > 0){
      minPrice = price;
    }

  });

  document.getElementById("availableSlots").innerText =
    totalAvailable + " Slots";

    document.getElementById("liveStatsText").innerText =
  totalAvailable + " parking slots available near you";

  document.getElementById("nearestParking").innerText =
    nearest;

  document.getElementById("avgPrice").innerText =
    "₹" + (count ? Math.round(totalPrice / count) : 0) + "/hr";

}


function loadNavUserName(){
  firebase.auth().onAuthStateChanged((user)=>{
    if(!user) return;

    db.collection("users").doc(user.uid).get()
    .then((doc)=>{
      const name = doc.exists ? doc.data().name : "User";
      document.getElementById("navUserName").innerText = name;
    });
  });
}

// -------------------------------
// CLICK OUTSIDE RESET (ADD AT END)
document.addEventListener("click", function(e){

  const container = document.getElementById("recommendedSlot");

  if(!container) return;

  if(!container.contains(e.target)){

    container.innerHTML = `
      <p class="text-muted text-center">
        Click "Find Best Slot" to view parking
      </p>
    `;

  }

});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/service-worker.js")
    .then(() => console.log("PWA Ready ✅"))
    .catch(err => console.log(err));
}