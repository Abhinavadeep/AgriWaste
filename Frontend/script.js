// ===============================
// SHOW SECTIONS (ADMIN SIDEBAR)
// ===============================

function showSection(sectionId){

document.querySelectorAll(".section").forEach(sec=>{
sec.style.display = "none";
});

const active = document.getElementById(sectionId);

if(active){
active.style.display = "block";
}

}


// ===============================
// ADMIN REGISTER (EMAIL BASED)
// ===============================

function registerAdmin(){

const email = document.getElementById("adminEmail").value;
const pass = document.getElementById("adminPass").value;
const msg = document.getElementById("adminRegMsg");

if(email === "" || pass === ""){
msg.innerHTML = "Fill all fields";
return;
}

// simple email validation
if(!email.includes("@")){
msg.innerHTML = "Enter valid email";
return;
}

let admins = JSON.parse(localStorage.getItem("admins")) || [];

let exists = admins.find(a => a.email === email);

if(exists){
msg.innerHTML = "Admin already exists";
return;
}

admins.push({
email:email,
password:pass
});

localStorage.setItem("admins", JSON.stringify(admins));

msg.innerHTML = "Admin registered successfully";

setTimeout(()=>{
window.location.href = "admin-login.html";
},1500);

}


// ===============================
// ADMIN LOGIN (EMAIL BASED)
// ===============================

function loginAdmin(){

const email = document.getElementById("adminLoginEmail").value;
const pass = document.getElementById("adminLoginPass").value;

let admins = JSON.parse(localStorage.getItem("admins")) || [];

let valid = admins.find(a => a.email === email && a.password === pass);

if(valid){

localStorage.setItem("adminLoggedIn","true");
localStorage.setItem("adminEmail",email);

window.location.href = "admin.html";

}else{

alert("Invalid email or password");

}

}


// ===============================
// ADMIN LOGOUT
// ===============================

function adminLogout(){

localStorage.removeItem("adminLoggedIn");
localStorage.removeItem("adminEmail");

window.location.href = "admin-login.html";

}


// ===============================
// FARMER REGISTRATION
// ===============================

function registerFarmer(){

const name = document.getElementById("regName").value;
const phone = document.getElementById("regPhone").value;
const pass = document.getElementById("regPass").value;
const address = document.getElementById("regAddress").value;
const msg = document.getElementById("regMsg");

if(name === "" || phone === "" || pass === "" || address === ""){
msg.innerHTML = "Please fill all fields";
return;
}

let users = JSON.parse(localStorage.getItem("farmers")) || [];

let exists = users.find(u => u.phone === phone);

if(exists){
msg.innerHTML = "Phone number already registered";
return;
}

users.push({
name:name,
phone:phone,
password:pass,
address:address
});

localStorage.setItem("farmers",JSON.stringify(users));

msg.innerHTML = "Registration successful";

setTimeout(()=>{
window.location.href="farmer-login.html";
},1500);

}


// ===============================
// FARMER LOGIN
// ===============================

function loginFarmer(){

const phone = document.getElementById("loginPhone").value;
const password = document.getElementById("loginPass").value;

let users = JSON.parse(localStorage.getItem("farmers")) || [];

let validUser = users.find(u => u.phone === phone && u.password === password);

if(validUser){

localStorage.setItem("farmerLoggedIn","true");
localStorage.setItem("currentFarmer",phone);
localStorage.setItem("farmerName",validUser.name);
localStorage.setItem("farmerAddress",validUser.address);

window.location.href="farmer.html";

}else{

alert("Invalid phone number or password");

}

}


// ===============================
// FARMER LOGOUT
// ===============================

function logout(){

localStorage.removeItem("farmerLoggedIn");
localStorage.removeItem("currentFarmer");
localStorage.removeItem("farmerName");
localStorage.removeItem("farmerAddress");

window.location.href="farmer-login.html";

}


// ===============================
// IMAGE UPLOAD (AI DETECTION)
// ===============================

async function uploadImage(){

const fileInput = document.getElementById("imageInput");
const resultDiv = document.getElementById("result");

if(!fileInput.files.length){
alert("Select image first");
return;
}

const file = fileInput.files[0];

const formData = new FormData();

formData.append("image",file);
formData.append("farmer",localStorage.getItem("currentFarmer"));
formData.append("name",localStorage.getItem("farmerName"));
formData.append("address",localStorage.getItem("farmerAddress"));

resultDiv.innerHTML = "Analyzing waste using AI...";

const response = await fetch("http://127.0.0.1:5000/detect",{
method:"POST",
body:formData
});

const data = await response.json();

resultDiv.innerHTML = "";

data.forEach(item=>{

let price = item.price_per_kg;

if(price === "Unknown" || price === undefined){
price = "Price not available";
}else{
price = "₹" + price + " / kg";
}

resultDiv.innerHTML += `
<div style="background:#f5f5f5;padding:12px;margin:10px;border-radius:8px;border:1px solid #ddd">
<b>Waste Type:</b> ${item.waste} <br>
<b>Price:</b> ${price}
</div>
`;

});

}


// ===============================
// LOAD ADMIN SUBMISSIONS
// ===============================

async function loadSubmissions(){

const container = document.getElementById("adminData");
const table = document.getElementById("submissionList");

container.innerHTML = "Loading...";
table.innerHTML = "";

const response = await fetch("http://127.0.0.1:5000/submissions");
const data = await response.json();

container.innerHTML = "";

data.forEach((item)=>{

const waste = item.detected_waste.map(w=>w.waste).join(",");

const card = document.createElement("div");
card.className = "admin-card";

card.innerHTML = `
<div class="image-box" onclick="viewImage('${item.image}')">
<img src="data:image/jpeg;base64,${item.image}">
</div>

<p><strong>Name:</strong> ${item.name || "N/A"}</p>
<p><strong>Phone:</strong> ${item.farmer}</p>
<p><strong>Waste:</strong> ${waste}</p>
<p><strong>Address:</strong> ${item.address || "N/A"}</p>
<p class="status">Status: ${item.status}</p>

<div class="button-group">
<button class="approve-btn" onclick="approve('${item._id}')">Approve</button>
<button class="reject-btn" onclick="reject('${item._id}')">Reject</button>
</div>
`;

container.appendChild(card);

table.innerHTML += `
<tr>
<td>${item.name || "N/A"}</td>
<td>${waste}</td>
<td>${item.farmer}</td>
<td>${item.address || "N/A"}</td>
</tr>
`;

});

}


// ===============================
// IMAGE FULLSCREEN VIEW
// ===============================

function viewImage(base64){

const modal = document.createElement("div");
modal.className = "image-modal";

modal.innerHTML = `<img src="data:image/jpeg;base64,${base64}">`;

modal.onclick = function(){
modal.remove();
}

document.body.appendChild(modal);

}


// ===============================
// APPROVE SUBMISSION
// ===============================

async function approve(id){

await fetch("http://127.0.0.1:5000/approve",{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({id:id})
});

loadSubmissions();
loadAnalytics();

}


// ===============================
// REJECT SUBMISSION
// ===============================

async function reject(id){

await fetch("http://127.0.0.1:5000/reject",{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({id:id})
});

loadSubmissions();
loadAnalytics();

}


// ===============================
// ANALYTICS
// ===============================

async function loadAnalytics(){

const response = await fetch("http://127.0.0.1:5000/submissions");
const data = await response.json();

let counts = {};

data.forEach(item=>{
item.detected_waste.forEach(w=>{
counts[w.waste] = (counts[w.waste] || 0) + 1;
});
});

const labels = Object.keys(counts);
const values = Object.values(counts);

const ctx = document.getElementById("analyticsChart");
const type = document.getElementById("graphType").value;

if(window.chart){
window.chart.destroy();
}

window.chart = new Chart(ctx,{
type:type,
data:{
labels:labels,
datasets:[{
label:"Waste Count",
data:values
}]
}
});

}