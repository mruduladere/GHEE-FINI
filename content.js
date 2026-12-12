/* EDIT THIS FILE to put your real work and people on the site. */
window.GF = {
  contact: {
    email: "hello@your-domain.com",
    instagram: "https://www.instagram.com/",   // add your handle
    behance:   "https://www.behance.net/",     // add your handle
    linkedin:  "https://www.linkedin.com/"     // add your page
  },

  // image: "" uses generated placeholder art. Set it to a file path (e.g. "work/one.jpg") to use your own.
  projects: [
    { name:"Project One",   cat:"Brand Identity",   year:"2026", image:"", text:"A placeholder for an identity project. Say what the brand needed and what you made." },
    { name:"Project Two",   cat:"UI/UX Design",     year:"2026", image:"", text:"A placeholder for a product or app design. Name the problem and the change you made." },
    { name:"Project Three", cat:"Motion Graphics",  year:"2025", image:"", text:"A placeholder for a motion piece. Describe the idea that moves." },
    { name:"Project Four",  cat:"Web Development",  year:"2025", image:"", text:"A placeholder for a website build. Mention what visitors can do there." },
    { name:"Project Five",  cat:"Creative Experiment", year:"2025", image:"", text:"A placeholder for something you made because you wanted to." }
  ],

  services: [
    { name:"Brand Identity",        text:"Names, marks and systems with a pulse.",        tags:["Logo","Voice","Guidelines"] },
    { name:"Graphic Design",        text:"Posters, packaging and things people pin up.",  tags:["Print","Social","Packaging"] },
    { name:"UI/UX Design",          text:"Interfaces that make sense and feel good.",     tags:["Research","Flows","Prototypes"] },
    { name:"Web Development",       text:"Sites built to move, load and work.",           tags:["Front end","WebGL","CMS"] },
    { name:"Motion Graphics",       text:"Type and shapes with somewhere to be.",         tags:["Titles","Loops","Explainers"] },
    { name:"Creative Experiments",  text:"The weird drawer. Half of it becomes work.",    tags:["Generative","3D","Play"] }
  ],

  // photo: "" shows a placeholder. Set it to a file path to use a real photograph.
  team: [1,2,3,4].map(function (n) {
    return {
      name:"Member 0" + n, photo:"",
      role:"Creative role 0" + n,
      short:"One line about this person's personality goes here.",
      intro:"A short introduction goes here: who this member is and what they bring to the studio.",
      skills:["Skill one","Skill two","Skill three","Skill four"],
      philosophy:"This member's creative philosophy, in their own words."
    };
  })
};
