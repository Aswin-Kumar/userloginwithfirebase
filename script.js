const firebaseConfig = {
  apiKey: "AIzaSyD6bcyGRs_5-1P0GxnM5GfNgyEx67j_ETg",
  authDomain: "loginsys-efaf8.firebaseapp.com",
  projectId: "loginsys-efaf8",
  storageBucket: "loginsys-efaf8.firebasestorage.app",
  messagingSenderId: "947322488458",
  appId: "1:947322488458:web:5ba776540453b8a4260f73"
};

// ✅ Initialize Firebase
firebase.initializeApp(firebaseConfig);

// ✅ Get Auth and Firestore
const auth = firebase.auth();
const db = firebase.firestore();


// DOM Elements
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const authSection = document.getElementById("authSection");
const userSection = document.getElementById("userSection");
const welcomeMsg = document.getElementById("welcomeMsg");

// 🔐 Sign Up
function signUp() {
  auth.createUserWithEmailAndPassword(emailInput.value, passwordInput.value)
    .then(() => {
      alert("Signed up successfully!");
      emailInput.value = "";
      passwordInput.value = "";
    })
    .catch(error => alert(error.message));
}

// 🔐 Login
function login() {
  auth.signInWithEmailAndPassword(emailInput.value, passwordInput.value)
    .then(() => {
      alert("Logged in successfully!");
    })
    .catch(error => alert(error.message));
}

// 🔓 Logout
function logout() {
  if (unsubscribeTasksListener) {
    unsubscribeTasksListener(); // stop listening to old user's tasks
    unsubscribeTasksListener = null;
  }

  auth.signOut()
    .then(() => {
      alert("Logged out!");
    });
}

// 🧠 Auth State Change Listener
auth.onAuthStateChanged(user => {
  if (user) {
    authSection.style.display = "none";
    userSection.style.display = "block";
    welcomeMsg.innerText = `Welcome, ${user.email}`;
    fetchTasks();
  } else {
    authSection.style.display = "block";
    userSection.style.display = "none";
    taskList.innerHTML = "";
  }
});

// ➕ Add Task
function addTask() {
  const task = taskInput.value.trim();
  const user = auth.currentUser;

  if (!user) {
    alert("You must be logged in to add a task.");
    return;
  }

  if (!task) {
    alert("Please enter a task.");
    return;
  }

  db.collection("tasks").add({
    uid: user.uid,
    task: task,
    created: firebase.firestore.FieldValue.serverTimestamp()
  })
  .then(() => {
    alert("Task added!");
    taskInput.value = "";
    fetchTasks(); // <- not "loadTasks" here
  })
  .catch(error => {
    console.error("Error adding task:", error);
    alert("Error adding task");
  });
}


let unsubscribeTasksListener = null;

function fetchTasks() {
  const user = auth.currentUser;
  if (!user) return;

  // Stop any old listener to prevent duplicate updates
  if (unsubscribeTasksListener) {
    unsubscribeTasksListener();
  }

  // Clear old list while loading
  taskList.innerHTML = "<li style='color:gray;'>Loading tasks...</li>";

  // Real-time listener (without .where/.orderBy)
  unsubscribeTasksListener = db.collection("tasks").onSnapshot(snapshot => {
    taskList.innerHTML = ""; // Clear and re-render

    let found = false;
    snapshot.forEach(doc => {
      const data = doc.data();

      // 🧠 Filter manually: Only show tasks of the logged-in user
      if (data.uid === user.uid) {
        found = true;
        const li = document.createElement("li");
        li.textContent = data.task;
        taskList.appendChild(li);
      }
    });

    if (!found) {
      const li = document.createElement("li");
      li.textContent = "No tasks found.";
      li.style.color = "gray";
      taskList.appendChild(li);
    }
  }, error => {
    console.error("Error fetching tasks:", error);
    taskList.innerHTML = "<li style='color:red;'>Failed to load tasks.</li>";
  });
}
