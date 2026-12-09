(()=>{
"use strict";
const OWNER_ID="68ded28a-24f6-44eb-a623-e12a5c76a3e0",cfg=window.COMPASS_CONFIG;
if(!cfg||!window.supabase)return;
const sb=window.COMPASS_SUPABASE_CLIENT||window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
const el=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let assigned=[],staff=[],students=[],editing=null,mounted=false,listReady=false;
const sectionOptions=[["students","Student Profiles"],["goals","IEP Goals"],["programs","Assigned program names and status (no opening/running)"],["notes","Session Notes"],["reports","IEP progress summary"]];
const defaultSections=["students","goals"];
const fullProfileSections=["students","goals","programs","notes","reports"];
const modeFor=u=>u.role!=="view_only"?"full":Array.isArray(u.viewer_sections)&&u.viewer_sections.length===1&&u.viewer_sections[0]==="reports"?"reports":Array.isArray(u.viewer_sections)&&fullProfileSections.every(x=>u.viewer_sections.includes(x))?"profile":"view";
const modeLabel=m=>m==="full"?"Full Access":m==="reports"?"Report View Only":m==="profile"?"View Only":"Custom View Only";
const accessMode=()=>el("adminAccessMode").value;
const chosenRole=()=>accessMode()==="full"?el("adminRole").value:"view_only";
function renderPermissions(values=defaultSections){
 const panel=el("adminPermissions"),target=staff.find(u=>u.id===editing),mode=accessMode(),viewer=mode==="view";
 panel.hidden=!viewer;
 el("adminRoleLabel").hidden=false;
 el("adminRole").disabled=false;
 el("adminRole").required=true;
 panel.innerHTML='<fieldset style="border:1px solid #d5e1ec;border-radius:12px;padding:12px;margin:10px 0"><legend>Website access</legend>'+sectionOptions.map(([key,label])=>'<label style="display:flex;align-items:center;gap:10px"><input type="checkbox" data-view-section="'+key+'" '+(values.includes(key)?'checked':'')+'><span>'+esc(label)+'</span></label>').join('')+'<p class="help">Unchecked sections are blank. All enabled sections are read-only. Offline Programs, Admin, data entry and running programs remain blocked.</p></fieldset>';
 el("adminRoleHelp").textContent=mode==="full"?"Staff can use the regular COMPASS tools permitted by their staff role, for selected students. Full Access does not grant platform administration.":mode==="reports"?"Read-only student reports, IEP progress and behavior-rate summaries. Other sections, program execution and editing are blocked.":mode==="profile"?"Full student profile with all ten profile tabs available to view. Editing, program execution, offline programs and administration are blocked.":"Select exactly what this person can view.";
 if(target&&!target.caseload_only)el("adminRoleHelp").textContent+=" Saving switches classroom-based access to the individually selected students. This requires confirmation.";
}
function selectedSections(){return accessMode()==="profile"?fullProfileSections.slice():accessMode()==="reports"?["reports"]:accessMode()==="view"?[...el("adminPermissions").querySelectorAll("[data-view-section]:checked")].map(n=>n.dataset.viewSection):null}
async function viewAs(id){if(typeof window.COMPASS_VIEW_AS!=="function"){message("Reload COMPASS to activate View As.","error");return}await window.COMPASS_VIEW_AS(id)}
function extraOpen(){const items=el("compassAdditionalNav"),toggle=el("compassAdditionalToggle");if(items)items.hidden=false;if(toggle)toggle.setAttribute("aria-expanded","true")}
function setup(){
if(mounted)return;
const sidebar=el("sidebar"),main=document.querySelector("#app main.main");
const extra=el("compassAdditionalToggle"),nav=el("compassAdditionalNav");
if(!sidebar||!main||!extra||!nav)return;
mounted=true;
const styles=document.createElement("style");styles.textContent=[
"#page-admin-users .admin-columns{display:grid;grid-template-columns:minmax(270px,1fr) minmax(300px,1fr);gap:18px}",
"#page-admin-users .admin-panel{padding:22px}#page-admin-users label{display:block;font-weight:750;margin:10px 0;font-size:14px}",
"#page-admin-users label>.control{display:block;width:100%;margin-top:6px}",
"#page-admin-users .student-choices{max-height:260px;overflow:auto;border:1px solid #d5e1ec;border-radius:12px;padding:7px 12px;background:#f8fbff}",
"#page-admin-users .student-choices label{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid #e5edf4;font-weight:600}",
"#page-admin-users .student-choices input{width:18px;height:18px;flex:none}",
"#page-admin-users #adminStudents .student-select-row{display:flex!important;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:52px;padding:10px 12px;margin:5px 0;border:1px solid #cbdceb;border-radius:8px;background:white;color:#153d65;text-align:left;cursor:pointer;pointer-events:auto!important;touch-action:manipulation;white-space:normal;font:inherit;box-sizing:border-box}",
"#page-admin-users #adminStudents .student-select-row[aria-pressed=true]{background:#e8f2ff;border-color:#216ac5;color:#12477f}#page-admin-users .student-select-state{font-size:12px;font-weight:800;white-space:nowrap;flex:none}#page-admin-users .student-select-row:focus-visible{outline:3px solid #2477d7;outline-offset:2px}",

"#page-admin-users .user-row{border-bottom:1px solid #dee8f4;padding:13px 0;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}",
"#page-admin-users .user-row small{display:block;color:#637d95;margin-top:4px}#page-admin-users .help{color:#647c96;font-size:13px;line-height:1.4}",
"#page-admin-users #adminMessage{margin:12px 0;font-size:14px;min-height:23px;color:#52718b}",
"#page-admin-users #adminMessage.error{color:#b1293d}#page-admin-users #adminMessage.ok{color:#147648}",
"@media(max-width:950px){#page-admin-users .admin-columns{grid-template-columns:1fr}}"
].join("\n");document.head.appendChild(styles);
const button=document.createElement("button");button.type="button";button.dataset.page="admin-users";button.id="compassAdminNav";button.textContent="Administration";
nav.insertBefore(button,nav.querySelector('button[data-page="settings"]'));
const page=document.createElement("section");page.id="page-admin-users";page.className="page";page.hidden=true;page.innerHTML=
'<div class="content"><div class="page-head"><div><h1>User Administration</h1><p class="subtitle">Invite staff, choose their email and assign a student caseload.</p></div></div>'+
'<div class="admin-columns"><article class="card admin-panel"><h2 id="adminFormHeading">Add User</h2>'+
'<p class="help">Only the platform owner can invite staff. Staff set their own password using their invitation email.</p>'+
'<form id="adminForm"><label>Full name<input id="adminFullName" class="control" required minlength="2" maxlength="120"></label>'+
'<label>Email address<input id="adminEmail" type="email" class="control" required></label>'+
'<label>Access mode<select id="adminAccessMode" class="control"><option value="full" selected>Full Access</option><option value="profile">View Only — Full Student Profile</option><option value="reports">Report View Only</option><option value="view">View Only (custom)</option></select></label>'+
'<label id="adminRoleLabel">Staff role<select id="adminRole" class="control" required><option value="" disabled>Select staff role</option><option value="rbt" selected>RBT</option><option value="para">Paraprofessional</option><option value="teacher">Teacher</option><option value="bcba">BCBA</option></select></label>'+
'<p class="help" id="adminRoleHelp"></p><div id="adminPermissions" hidden></div>'+
'<label>Students this user can access</label><div class="button-row" style="margin-bottom:7px"><button class="btn small" type="button" id="adminSelectAll">Select All</button><button class="btn small" type="button" id="adminClearAll">Clear All</button><small id="adminStudentCount"></small></div><div class="student-choices" id="adminStudents">Loading students…</div>'+
'<p class="help">Check each student this user may access. Unchecked students are excluded from the assigned caseload. An empty selection means no assigned students.</p>'+
'<div class="button-row"><button class="btn primary" id="adminSubmit" type="submit">Add User &amp; Send Invitation</button><button class="btn" id="adminPreview" type="button" hidden>View As (saved access)</button><button class="btn" id="adminCancel" type="button" hidden>Cancel Edit</button></div>'+
'<div id="adminMessage" role="status"></div></form><section id="adminPasswordPanel" hidden style="margin-top:22px;border-top:1px solid #d5e1ec;padding-top:18px"><h3>Set Temporary Password</h3><p class="help">Change this staff member’s login password directly. No reset email is required. The staff member must choose a new password at their next sign-in.</p><form id="adminPasswordForm" autocomplete="off"><label>Temporary password<input id="adminTempPassword" type="password" class="control" autocomplete="new-password" minlength="12" maxlength="72" required></label><div class="button-row"><button type="button" class="btn small" id="adminGeneratePassword">Generate Strong Password</button><button type="button" class="btn small" id="adminShowPassword">Show Password</button></div><label>Confirm temporary password<input id="adminTempConfirm" type="password" class="control" autocomplete="new-password" minlength="12" maxlength="72" required></label><button type="submit" class="btn primary" id="adminSetPassword">Set Temporary Password</button><p class="help">Share the temporary password privately with the intended staff member. It is not sent by email or displayed again by COMPASS.</p><div id="adminPasswordMessage" role="status" style="font-size:14px;min-height:20px"></div></form></section></article>'+
'<article class="card admin-panel"><div class="panel-head"><h2>Staff Accounts</h2><div class="button-row"><button class="btn primary small" id="adminAddUser" type="button">+ Add User</button><button class="btn small" id="adminRefresh" type="button">Refresh</button></div></div>'+
'<div id="adminStaff">Loading staff…</div></article></div></div>';
main.appendChild(page);
button.addEventListener("click",()=>{extraOpen();refresh()});
el("adminCancel").addEventListener("click",reset);el("adminPreview").addEventListener("click",()=>{if(editing)void viewAs(editing)});
el("adminRefresh").addEventListener("click",refresh);
el("adminAddUser").addEventListener("click",()=>{if(el("adminSubmit").disabled)return;reset();message("");el("adminFormHeading").scrollIntoView({behavior:"smooth",block:"start"});el("adminFullName").focus({preventScroll:true});});
el("adminForm").addEventListener("submit",submit);
el("adminPasswordForm").addEventListener("submit",setTemporaryPassword);
el("adminGeneratePassword").addEventListener("click",()=>{
 const chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$%_-";
 const bytes=crypto.getRandomValues(new Uint8Array(20));
 const value="C!9a"+Array.from(bytes,b=>chars[b%chars.length]).join("");
 el("adminTempPassword").value=value;el("adminTempConfirm").value=value;
 el("adminTempPassword").type="text";el("adminShowPassword").textContent="Hide Password";
 el("adminPasswordMessage").textContent="Generated locally. Copy it privately before saving.";
});
el("adminShowPassword").addEventListener("click",()=>{
 const field=el("adminTempPassword");field.type=field.type==="password"?"text":"password";
 el("adminShowPassword").textContent=field.type==="password"?"Show Password":"Hide Password";
});
el("adminAccessMode").addEventListener("change",()=>{const u=staff.find(u=>u.id===editing);renderPermissions(u&&modeFor(u)==="view"?u.viewer_sections??defaultSections:defaultSections)});
el("adminSelectAll").addEventListener("click",()=>{if(!listReady||el("adminSubmit").disabled)return;assigned=students.map(s=>String(s.id));renderStudents()});
el("adminClearAll").addEventListener("click",()=>{if(!listReady||el("adminSubmit").disabled)return;assigned=[];renderStudents()});
renderPermissions();
el("adminStudents").addEventListener("click",event=>{
 const row=event.target.closest("[data-admin-student-id]");
 if(!row||!el("adminStudents").contains(row)||!listReady||el("adminSubmit").disabled)return;
 event.preventDefault();event.stopPropagation();
 toggleStudent(row.dataset.adminStudentId);
 updateStudentRows();
});
el("adminStaff").addEventListener("click",async event=>{
 const edit=event.target.closest("[data-edit-id]"),toggle=event.target.closest("[data-toggle-id]"),remove=event.target.closest("[data-delete-id]"),preview=event.target.closest("[data-view-as-id]");
 if(el("adminSubmit").disabled||el("adminSetPassword").disabled)return;
 if(preview){try{await viewAs(preview.dataset.viewAsId)}catch(e){message(e.message,"error")}return}
 if(edit){const u=staff.find(s=>s.id===edit.dataset.editId);if(!u)return;
 editing=u.id;assigned=Array.isArray(u.student_ids)?u.student_ids.map(String):[];
 el("adminFormHeading").textContent="Edit Staff Account";el("adminFullName").value=u.full_name||"";el("adminEmail").value=u.email||"";
 el("adminRole").querySelectorAll("[data-existing-role]").forEach(o=>o.remove());
 if(u.role&&u.role!=="view_only"&&![...el("adminRole").options].some(o=>o.value===u.role)){const option=new Option(u.role,u.role);option.dataset.existingRole="true";el("adminRole").add(option)}
 el("adminRole").value=u.role==="view_only"?(u.viewer_staff_role||""):u.role;
 el("adminAccessMode").value=u.setup_pending?"profile":modeFor(u);
 ["adminFullName","adminEmail"].forEach(id=>el(id).disabled=false);el("adminEmail").readOnly=!!u.setup_pending;
 el("adminSubmit").textContent="Save Changes";el("adminCancel").hidden=false;el("adminPreview").hidden=!!u.setup_pending;clearPasswordPanel();el("adminPasswordPanel").hidden=!!u.setup_pending||!u.active||!["bcba","teacher","rbt","para","view_only"].includes(u.role);renderStudents();renderPermissions(u.viewer_sections??defaultSections);el("adminFormHeading").scrollIntoView({behavior:"smooth",block:"start"});}
 if(remove){const u=staff.find(s=>s.id===remove.dataset.deleteId);if(!u)return;
 if(!confirm("Delete staff account for "+(u.full_name||u.email)+"? Their login will be blocked and the account removed from this list. Existing student records will be preserved."))return;
 remove.disabled=true;try{const r=await api({action:"delete",user_id:u.id,confirm_delete:true});if(editing===u.id)reset();message(r.message,"ok");await refresh()}catch(e){message(e.message,"error")}finally{remove.disabled=false}return;}
 if(toggle){const u=staff.find(s=>s.id===toggle.dataset.toggleId);if(!u||!u.caseload_only)return;
 if(!confirm((u.active?"Disable":"Enable")+" access for "+u.email+"?"))return;
 try{const r=await api({action:"set_active",user_id:u.id,active:!u.active});message(r.message,"ok");await refresh()}catch(e){message(e.message,"error")}}
});
}
function message(msg,cls=""){const x=el("adminMessage");if(!x)return;x.textContent=msg||"";x.className=cls;}
async function api(payload){
 const {data:{session}}=await sb.auth.getSession();if(!session?.access_token)throw Error("Please sign in again.");
 const {data,error}=await sb.functions.invoke("compass-admin-users",{body:payload,headers:{Authorization:"Bearer "+session.access_token}});
 if(error){let d;try{d=await error.context.json()}catch(_){}throw Error(d?.error||error.message||"Unable to complete the request.")}
 if(data?.error)throw Error(data.error);
 return data;
}
function toggleStudent(id){
 id=String(id);
 if(!students.some(s=>String(s.id)===id))return;
 assigned=assigned.includes(id)?assigned.filter(x=>x!==id):[...assigned,id];
}
function updateStudentRows(){
 const n=el("adminStudents");if(!n)return;
 for(const row of n.querySelectorAll("[data-admin-student-id]")){
  const selected=assigned.includes(row.dataset.adminStudentId);
  row.setAttribute("aria-pressed",String(selected));
  row.querySelector(".student-select-state").textContent=selected?"✓ Selected":"+ Select";
 }
 el("adminStudentCount").textContent=assigned.length+" of "+students.length+" selected";
}
function renderStudents(){
 const n=el("adminStudents");if(!n)return;
 if(!listReady){n.textContent="Student list unavailable. Click Refresh to retry.";el("adminStudentCount").textContent="";return}
 n.innerHTML=students.length?students.map(s=>
 '<button type="button" class="student-select-row" data-admin-student-id="'+esc(s.id)+'" aria-pressed="false"><span><strong>'+esc(s.display_label||s.student_code||"Student")+'</strong><br><small class="help">'+esc(s.grade_level||"")+'</small></span><span class="student-select-state">+ Select</span></button>'
 ).join(""):"No students available.";
 updateStudentRows();
}
function renderStaff(){
 const n=el("adminStaff");if(!n)return;
 n.innerHTML=staff.length?staff.map(u=>
 '<div class="user-row"><div><strong>'+esc(u.full_name||u.email)+'</strong><small>'+esc(u.email)+' · '+esc(u.setup_pending?"Pending staff setup":modeLabel(modeFor(u))+" · "+(u.role==="view_only"?(u.viewer_staff_role||"Role not selected"):u.role).toUpperCase())+' · '+(u.setup_pending?"Invitation setup incomplete":u.active?"Active":"Disabled")+(u.password_change_required?" · Password change required":"")+'</small><small>'+ (u.caseload_only?u.student_ids.length+" assigned student(s)":"Existing classroom-based staff") +'</small></div><div class="button-row">'+
 '<button class="btn small" data-edit-id="'+esc(u.id)+'">'+(u.setup_pending?"Finish Setup":"Edit")+'</button>'+(!u.setup_pending?'<button class="btn small" data-view-as-id="'+esc(u.id)+'">View As</button><button class="btn small danger" data-delete-id="'+esc(u.id)+'">Delete</button>':'')+
 (u.caseload_only&&!u.setup_pending?'<button class="btn small" data-toggle-id="'+esc(u.id)+'">'+(u.active?"Disable":"Enable")+'</button>':"")+
 '</div></div>'
 ).join(""):"No staff accounts yet.";
}
let refreshSeq=0;
async function refresh(){
 const seq=++refreshSeq;
 try{
  const d=await api({action:"list"});
  if(seq!==refreshSeq)return;
  if(!Array.isArray(d.staff)||!Array.isArray(d.students))throw Error("Staff or student list did not load.");
  staff=d.staff;students=d.students;listReady=true;
  renderStudents();renderStaff();
 }catch(e){if(seq!==refreshSeq)return;listReady=false;renderStudents();message(e.message,"error")}
}
function clearPasswordPanel(){
 el("adminPasswordForm").reset();el("adminTempPassword").type="password";el("adminShowPassword").textContent="Show Password";el("adminPasswordMessage").textContent="";el("adminPasswordPanel").hidden=true;
}
async function setTemporaryPassword(event){
 event.preventDefault();const u=staff.find(s=>s.id===editing),button=el("adminSetPassword"),msg=el("adminPasswordMessage");
 if(!u||!u.active||u.setup_pending||button.disabled||el("adminSubmit").disabled)return;
 const password=el("adminTempPassword").value,confirmation=el("adminTempConfirm").value;
 if(password.length<12||new TextEncoder().encode(password).length>72||password!==confirmation){msg.textContent="Use matching passwords of at least 12 characters and no more than 72 UTF-8 bytes.";return}
 if(!confirm("Reset the login password for "+u.email+"? Existing credentials will stop working. Student access and role will remain unchanged."))return;
 button.disabled=true;el("adminSubmit").disabled=true;msg.textContent="Saving temporary password…";
 try{
  const result=await api({action:"set_temporary_password",user_id:u.id,password,confirm_reset:true});
  el("adminPasswordForm").reset();el("adminTempPassword").type="password";el("adminShowPassword").textContent="Show Password";
  msg.textContent=result.message||"Temporary password set.";await refresh();
 }catch(e){msg.textContent=e.message||"Password reset failed."}
 finally{button.disabled=false;el("adminSubmit").disabled=false}
}
function reset(){
 clearPasswordPanel();
 editing=null;assigned=[];el("adminRole").querySelectorAll("[data-existing-role]").forEach(o=>o.remove());el("adminForm").reset();
 ["adminFullName","adminEmail","adminRole"].forEach(id=>el(id).disabled=false);el("adminEmail").readOnly=false;
 el("adminFormHeading").textContent="Add User";el("adminSubmit").textContent="Add User & Send Invitation";el("adminCancel").hidden=true;el("adminPreview").hidden=true;renderStudents();renderPermissions();
}
async function submit(event){
 event.preventDefault();if(!listReady){message("Refresh the student list before saving.","error");return}const target=staff.find(u=>u.id===editing),convert=!!(target&&!target.caseload_only);if(!el("adminRole").value){message("Choose a staff role.","error");return}if(convert&&!confirm("Switch this account to individually selected student access ("+assigned.length+" students) and "+modeLabel(accessMode())+"? Existing classroom-wide access will be replaced by this caseload."))return;const btn=el("adminSubmit");btn.disabled=true;message(editing?"Saving staff account…":"Sending invitation…");
 try{
 const response=editing?await api({action:"edit",user_id:editing,full_name:el("adminFullName").value.trim(),email:el("adminEmail").value.trim(),role:chosenRole(),staff_role:el("adminRole").value,student_ids:assigned,viewer_sections:selectedSections(),confirm_caseload_conversion:convert}):
 await api({action:"invite",full_name:el("adminFullName").value.trim(),email:el("adminEmail").value.trim(),role:chosenRole(),staff_role:el("adminRole").value,student_ids:assigned,viewer_sections:selectedSections()});
 reset();message(response.message||"Saved.","ok");await refresh();
 }catch(e){message(e.message,"error")}finally{btn.disabled=false}
}
async function gate(){
 const {data:{user}}=await sb.auth.getUser();if(!user||user.id!==OWNER_ID)return;
 const {data:profile}=await sb.from("profiles").select("role,active").eq("id",user.id).maybeSingle();
 if(profile?.role==="platform_admin"&&profile.active===true){setup();if(location.hash==="#admin-users"){extraOpen();refresh()}}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>gate(),{once:true});else gate();
sb.auth.onAuthStateChange(event=>{if(event==="SIGNED_IN")setTimeout(()=>gate(),0)});
})();