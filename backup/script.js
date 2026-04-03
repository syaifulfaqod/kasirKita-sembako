window.onload = function () {
    // Placeholder Client ID - User must replace this!
    const CLIENT_ID = "YOUR_GOOGLE_CLIENT_ID";

    google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleCredentialResponse
    });

    // Attach click handler to the custom "Masuk dengan Google" button
    const googleBtn = document.querySelector(".google-btn");

    // We can't easily trigger the native secure popup on a custom button click due to Google's security policies 
    // without using the renderButton. However, we can use the 'google.accounts.id.prompt()' 
    // which shows the One Tap or the pop-up in the top right. 
    // A common workaround to have a custom button is to render the Google Button with opacity 0 on top of the custom button.

    // For this implementation, we will use the prompt() method which is the "One Tap" experience
    // or we can try to render the button invisibly.

    // Let's go with the invisible button overlay approach for maximum compatibility with the custom design.
    // We will create a div, render the button there, and position it over our custom button.

    // Create wrapper for the official button
    const buttonWrapper = document.createElement("div");
    buttonWrapper.id = "google_button_wrapper";
    buttonWrapper.style.position = "absolute";
    buttonWrapper.style.top = "0";
    buttonWrapper.style.left = "0";
    buttonWrapper.style.width = "100%";
    buttonWrapper.style.height = "100%";
    buttonWrapper.style.opacity = "0.01"; // Nearly invisible but clickable
    buttonWrapper.style.overflow = "hidden";

    // Ensure the parent (.google-btn) is relative
    googleBtn.style.position = "relative";
    googleBtn.appendChild(buttonWrapper);

    google.accounts.id.renderButton(
        document.getElementById("google_button_wrapper"),
        { theme: "outline", size: "large", type: "standard", width: "400" } // Try to fill the area
    );
};

function handleCredentialResponse(response) {
    // Decode JWT
    const responsePayload = decodeJwtResponse(response.credential);

    console.log("ID: " + responsePayload.sub);
    console.log('Full Name: ' + responsePayload.name);
    console.log('Given Name: ' + responsePayload.given_name);
    console.log('Family Name: ' + responsePayload.family_name);
    console.log("Image URL: " + responsePayload.picture);
    console.log("Email: " + responsePayload.email);

    // Simple validation for Gmail
    if (responsePayload.email.endsWith("@gmail.com")) {
        // alert("Berhasil masuk sebagai " + responsePayload.name + "\nEmail: " + responsePayload.email);

        // Switch to mode selection view
        document.getElementById("login-view").style.display = "none";
        document.getElementById("mode-selection-view").style.display = "block";

        // Store user info if needed
        localStorage.setItem("user_name", responsePayload.name);
        localStorage.setItem("user_email", responsePayload.email);

    } else {
        alert("Mohon gunakan akun Gmail untuk masuk.");
    }
}

function selectMode(mode) {
    const userName = localStorage.getItem("user_name");

    if (mode === 'owner') {
        alert(`Masuk ke Mode Owner sebagai ${userName}`);
        // Redirect to owner dashboard
        // window.location.href = "owner_dashboard.html"; 
    } else if (mode === 'employee') {
        alert(`Masuk ke Mode Karyawan sebagai ${userName}`);
        // Redirect to employee dashboard
        // window.location.href = "employee_dashboard.html";
    }
}

function logoutGoogle() {
    // Clear session
    localStorage.removeItem("user_name");
    localStorage.removeItem("user_email");

    // Switch back to login view
    document.getElementById("login-view").style.display = "block";
    document.getElementById("mode-selection-view").style.display = "none";

    // Optional: Revoke google token if needed, or just sign out
    google.accounts.id.disableAutoSelect();
}

function decodeJwtResponse(token) {
    var base64Url = token.split('.')[1];
    var base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    var jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function (c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    return JSON.parse(jsonPayload);
}
