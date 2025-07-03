// Utility function to check if cookies are present
export const hasRequiredCookies = () => {
  // console.log('cookie = ' + JSON.stringify(document.cookie));
  return document.cookie.includes("notenode_access_token") && document.cookie.includes("notenode_id_token");
};

export function getCookie(cname: string): string {
  let name = cname + "=";
  let decodedCookie = decodeURIComponent(document.cookie);
  let ca = decodedCookie.split(";");
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) == " ") {
      c = c.substring(1);
    }
    if (c.indexOf(name) == 0) {
      return c.substring(name.length, c.length);
    }
  }
  return "";
}

export const removeCookie = (name:string ) => {
  document.cookie = `${name}=; Max-Age=0; path=/`;
};


