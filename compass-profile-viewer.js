/* Dedicated read-only UI. Does not mount the editable student workspace. */
window.COMPASS_PROFILE_VIEWER=async function(sb,profile){
 const esc=s=>String(s??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const app=document.getElementById("app"),landing=document.getElementById("landingScreen"),login=document.getElementById("loginScreen");
 landing?.classList.add("hidden");login?.classList.add("hidden");app?.classList.add("hidden");
 document.getElementById("compassViewer")?.remove();
 const root=document.createElement("div");root.id="compassViewer";
 root.innerHTML='<style>#compassViewer{min-height:100vh;display:grid;grid-template-columns:250px minmax(0,1fr);background:#f2f7fb;color:#10396c}#compassViewer aside{background:#10396c;color:white;padding:24px;display:flex;flex-direction:column;gap:12px}#compassViewer aside button{color:white;background:transparent;border:0;padding:12px;text-align:left;border-radius:8px;cursor:pointer;font:inherit}#compassViewer aside button.active{background:#28588c}#compassViewer main{padding:30px;min-width:0}#compassViewer .viewer-card{background:white;border:1px solid #d3dfeb;border-radius:14px;padding:18px;margin:16px 0;overflow-wrap:anywhere}#compassViewer .viewer-info{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px}#compassViewer .viewer-row{border-top:1px solid #e1e9f0;padding:12px 0}#compassViewer small{color:#637b98}#compassViewer select{max-width:100%;padding:10px;border:1px solid #b9cce1;border-radius:8px;font:inherit}#compassViewer .viewer-mode{background:#e6eef7;padding:6px 12px;border-radius:20px;font-weight:650;font-size:13px}#compassViewer h1,#compassViewer h2{margin:0 0 12px}#compassViewer p{margin:8px 0}@media(max-width:700px){#compassViewer{grid-template-columns:1fr}#compassViewer aside{padding:16px;gap:4px}#compassViewer main{padding:16px}}</style><aside><h2>COMPASS</h2><div>'+esc(profile.full_name||"Staff")+'</div><small style="color:#c9dbf1">Read-only account</small><button type="button" data-viewer-page="student-profile">Student Profile</button><button type="button" data-viewer-page="offline-programs">Offline Programs</button><button type="button" data-viewer-page="sessions">Session &amp; Notes</button><button type="button" data-viewer-page="progress">Reports</button><button type="button" data-viewer-page="admin-users">Admin</button><button type="button" id="viewerLogout">Sign Out</button></aside><main><h1 id="viewerHeading">Student Profile</h1><div id="viewerBody"></div></main>';
 document.body.append(root);
 const body=root.querySelector("#viewerBody"),heading=root.querySelector("#viewerHeading");
 let page="student-profile",selected="",students=[],loaded=false,seq=0;
 const labels={"student-profile":"Student Profile","offline-programs":"Offline Programs",sessions:"Session & Notes",progress:"Reports","admin-users":"Admin"};
 async function api(payload){const {data,error}=await sb.functions.invoke("compass-profile-viewer",{body:payload});if(error||data?.error)throw Error(data?.error||"Access could not be verified.");return data}
 function card(title,contents){return '<section class="viewer-card"><h2>'+esc(title)+'</h2>'+contents+'</section>'}
 function list(items,render){return items?.length?items.map(render).join(""):"<p>No records available.</p>"}
 function info(k,v){return '<div><small>'+esc(k)+'</small><p><strong>'+esc(v)+'</strong></p></div>'}
 function row(title,detail){return '<div class="viewer-row"><strong>'+esc(title)+'</strong><p>'+esc(detail)+'</p></div>'}
 function show(data){const s=data.student;const target=body.querySelector("#viewerDetails");if(!target)return;
  target.innerHTML=card(s.display_label||"Student",'<span class="viewer-mode">View only</span><div class="viewer-info">'+[info("Student ID",s.student_code),info("Grade",s.grade_level),info("School",data.school),info("Classroom",data.classroom),info("Status",s.status),info("Enrollment",s.enrollment_date)].join("")+'</div>')+
  card("IEP Goals",list(data.goals,g=>row(g.title,(g.description||"")+" · Current "+(g.current_percent??"—")+"% · Target "+(g.target_percent??"—")+"% · "+(g.status||""))))+
  card("IEP Services",list(data.services,g=>row(g.service_name,(g.monthly_required_minutes??"—")+" minutes/month")))+
  card("Assigned Programs",list(data.programs,g=>row(g.name,(g.status||"")+" · Goal "+(g.goal_percentage??"—")+"%")))+
  card("Behavior",info("Primary",(s.selected_behaviors||[]).join(", ")||"None selected")+info("Secondary",(s.secondary_behaviors||[]).join(", ")||"None selected"))+
  card("Assessments",list(data.assessments,a=>row(a.assessment_type,(a.provider||"")+" · "+(a.updated_at||"").slice(0,10))));
 }
 async function openProfile(){const n=++seq;const target=body.querySelector("#viewerDetails");if(!target)return;target.replaceChildren();if(!selected)return;target.textContent="Loading student profile…";try{const data=await api({action:"profile",student_id:selected});if(n===seq&&page==="student-profile")show(data)}catch(e){if(n===seq&&page==="student-profile")target.textContent=e.message}}
 async function navigate(name){if(!(name in labels))name="student-profile";page=name;const n=++seq;heading.textContent=labels[name];body.replaceChildren();root.querySelectorAll("[data-viewer-page]").forEach(b=>b.classList.toggle("active",b.dataset.viewerPage===name));
  if(name!=="student-profile")return; // Restricted sections are deliberately empty.
  body.textContent="Loading assigned students…";
  try{const d=await api({action:"list"});if(n!==seq||page!=="student-profile")return;students=d.students||[];if(!students.some(s=>s.id===selected))selected=students[0]?.id||"";
   body.innerHTML='<label for="viewerStudent">Assigned student</label><p><select id="viewerStudent" '+(!students.length?"disabled":"")+'>'+(!students.length?'<option>No assigned students</option>':students.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.display_label||s.student_code)+'</option>').join(""))+'</select></p><div id="viewerDetails"></div>';
   const select=body.querySelector("#viewerStudent");select.value=selected;select.addEventListener("change",()=>{selected=select.value;void openProfile()});if(selected)await openProfile();
  }catch(e){if(n===seq)body.textContent=e.message}
 }
 root.addEventListener("click",e=>{const b=e.target.closest("[data-viewer-page]");if(b){history.replaceState(null,"","#"+b.dataset.viewerPage);void navigate(b.dataset.viewerPage)}});
 root.querySelector("#viewerLogout").addEventListener("click",async()=>{body.replaceChildren();await sb.auth.signOut();location.reload()});
 window.addEventListener("hashchange",()=>void navigate(location.hash.slice(1)));
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&page==="student-profile")void navigate(page)});
 await navigate(location.hash.slice(1)||"student-profile");
};
