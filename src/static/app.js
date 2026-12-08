document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const signupContainer = document.getElementById("signup-container");
  const messageDiv = document.getElementById("message");
  const loginButton = document.getElementById("login-button");
  const logoutButton = document.getElementById("logout-button");
  const loginContainer = document.getElementById("login-container");
  const loginForm = document.getElementById("login-form");
  const cancelLoginButton = document.getElementById("cancel-login");
  const teacherName = document.getElementById("teacher-name");

  let isTeacher = false;

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");
    setTimeout(() => messageDiv.classList.add("hidden"), 5000);
  }

  function setTeacherStatus(authenticated, username) {
    isTeacher = authenticated;
    loginButton.classList.toggle("hidden", authenticated);
    logoutButton.classList.toggle("hidden", !authenticated);
    teacherName.classList.toggle("hidden", !authenticated);
    teacherName.textContent = authenticated ? `Logged in as ${username}` : "";
    signupContainer.classList.toggle("hidden", !authenticated);
    loginContainer.classList.add("hidden");
    fetchActivities();
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error("Unable to load activities");
      }
      const activities = await response.json();

      activitiesList.replaceChildren();
      activitySelect.replaceChildren(new Option("-- Select an activity --", ""));

      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const title = document.createElement("h4");
        title.textContent = name;
        activityCard.appendChild(title);

        const description = document.createElement("p");
        description.textContent = details.description;
        activityCard.appendChild(description);

        const schedule = document.createElement("p");
        schedule.innerHTML = `<strong>Schedule:</strong> `;
        schedule.append(document.createTextNode(details.schedule));
        activityCard.appendChild(schedule);

        const availability = document.createElement("p");
        availability.innerHTML = `<strong>Availability:</strong> `;
        availability.append(
          document.createTextNode(
            `${details.max_participants - details.participants.length} spots left`
          )
        );
        activityCard.appendChild(availability);

        const participantsContainer = document.createElement("div");
        participantsContainer.className = "participants-container";
        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";
        const participantsTitle = document.createElement("h5");
        participantsTitle.textContent = "Participants:";
        participantsSection.appendChild(participantsTitle);

        if (details.participants.length) {
          const participantsList = document.createElement("ul");
          details.participants.forEach((email) => {
            const participant = document.createElement("li");
            const participantEmail = document.createElement("span");
            participantEmail.className = "participant-email";
            participantEmail.textContent = email;
            participant.appendChild(participantEmail);

            if (isTeacher) {
              const removeButton = document.createElement("button");
              removeButton.className = "delete-btn";
              removeButton.type = "button";
              removeButton.textContent = "Remove";
              removeButton.dataset.activity = name;
              removeButton.dataset.email = email;
              participant.appendChild(removeButton);
            }
            participantsList.appendChild(participant);
          });
          participantsSection.appendChild(participantsList);
        } else {
          const emptyMessage = document.createElement("p");
          const emptyText = document.createElement("em");
          emptyText.textContent = "No participants yet";
          emptyMessage.appendChild(emptyText);
          participantsSection.appendChild(emptyMessage);
        }

        participantsContainer.appendChild(participantsSection);
        activityCard.appendChild(participantsContainer);
        activitiesList.appendChild(activityCard);

        activitySelect.add(new Option(name, name));
      });
    } catch (error) {
      activitiesList.textContent =
        "Failed to load activities. Please try again later.";
      console.error("Error fetching activities:", error);
    }
  }

  async function handleUnregister(event) {
    const button = event.target.closest(".delete-btn");
    if (!button) return;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          button.dataset.activity
        )}/unregister?email=${encodeURIComponent(button.dataset.email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Unable to unregister student");
      }
      showMessage(result.message, "success");
      fetchActivities();
    } catch (error) {
      showMessage(error.message || "Failed to unregister. Please try again.", "error");
      console.error("Error unregistering:", error);
    }
  }

  loginButton.addEventListener("click", () => {
    loginContainer.classList.remove("hidden");
    document.getElementById("username").focus();
  });

  cancelLoginButton.addEventListener("click", () => {
    loginContainer.classList.add("hidden");
    loginForm.reset();
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.get("username"),
          password: formData.get("password"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Unable to log in");
      }
      loginForm.reset();
      showMessage(result.message, "success");
      const statusResponse = await fetch("/auth/status");
      if (!statusResponse.ok) throw new Error("Unable to verify login status");
      const status = await statusResponse.json();
      setTeacherStatus(status.authenticated, status.username);
    } catch (error) {
      showMessage(error.message || "Unable to log in", "error");
      console.error("Error logging in:", error);
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      const response = await fetch("/auth/logout", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Unable to log out");
      showMessage(result.message, "success");
      setTeacherStatus(false);
    } catch (error) {
      showMessage(error.message || "Unable to log out", "error");
      console.error("Error logging out:", error);
    }
  });

  activitiesList.addEventListener("click", handleUnregister);

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = activitySelect.value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        { method: "POST" }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Unable to sign up student");
      }
      showMessage(result.message, "success");
      signupForm.reset();
      fetchActivities();
    } catch (error) {
      showMessage(error.message || "Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  fetch("/auth/status")
    .then((response) => {
      if (!response.ok) throw new Error("Unable to check teacher login status");
      return response.json();
    })
    .then((status) => setTeacherStatus(status.authenticated, status.username))
    .catch((error) => {
      console.error("Error checking teacher login status:", error);
      fetchActivities();
    });
});
