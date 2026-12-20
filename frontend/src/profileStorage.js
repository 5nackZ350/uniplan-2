const emptyProfile = {
  name: "Student",
  university: "",
  faculty: "",
  major: "Computer Engineering",
  picture: "",
};

export function readProfile() {
  try {
    return {
      ...emptyProfile,
      ...JSON.parse(localStorage.getItem("uniplan-profile") || "{}"),
    };
  } catch {
    return emptyProfile;
  }
}
