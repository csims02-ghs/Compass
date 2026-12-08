import { createClient } from "npm:@supabase/supabase-js@2";
const url=Deno.env.get("SUPABASE_URL")||"";
const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const anon=Deno.env.get("SUPABASE_ANON_KEY")||"";
const origin="https://csims02-ghs.github.io";
const headers={"access-control-allow-origin":origin,"access-control-allow-headers":"authorization, apikey, x-client-info, content-type","access-control-allow-methods":"POST,OPTIONS","content-type":"application/json","cache-control":"no-store","vary":"Origin"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const identity=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
function rows(result:any){if(result.error)throw result.error;return result.data||[]}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST"||req.headers.get("origin")!==origin)return reply({error:"Access denied."},403);
 try{
  const token=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
  const {data:{user},error}=await identity.auth.getUser(token);
  if(error||!user)return reply({error:"Sign in again."},401);
  const {data:p,error:pe}=await admin.from("profiles").select("active,caseload_only,profile_view_only").eq("id",user.id).maybeSingle();
  if(pe||!p?.active||!p.caseload_only||!p.profile_view_only)return reply({error:"Access denied."},403);
  const ids=rows(await admin.from("provider_caseloads").select("student_id").eq("provider_user_id",user.id).eq("status","active")).map((x:any)=>x.student_id);
  const input=await req.json().catch(()=>({}));
  if(input.action==="list"){
   const students=ids.length?rows(await admin.from("students").select("id,display_label,student_code,grade_level").in("id",ids).order("display_label")):[];
   return reply({students});
  }
  if(input.action!=="profile"||typeof input.student_id!=="string"||!ids.includes(input.student_id))return reply({error:"Student is not assigned to your account."},403);
  const sid=input.student_id;
  const [st,g,sv,sp,ass]=await Promise.all([
   admin.from("students").select("id,display_label,student_code,grade_level,status,enrollment_date,classroom_id,selected_behaviors,secondary_behaviors").eq("id",sid).single(),
   admin.from("student_iep_goals").select("title,goal_area,description,baseline_percent,target_percent,current_percent,status,review_date").eq("student_id",sid).order("annual_goal_number"),
   admin.from("student_service_requirements").select("service_name,monthly_required_minutes,active").eq("student_id",sid).eq("active",true),
   admin.from("student_compass_programs").select("program_id,status,goal_percentage").eq("student_id",sid).order("display_order"),
   admin.from("student_assessments").select("assessment_type,provider,updated_at").eq("student_id",sid).order("updated_at",{ascending:false})
  ]);
  if(st.error)throw st.error;
  const assignments=rows(sp),programIds=[...new Set(assignments.map((x:any)=>x.program_id))];
  const catalog=programIds.length?rows(await admin.from("compass_programming_programs").select("id,program_name").in("id",programIds)):[];
  const names=new Map(catalog.map((x:any)=>[x.id,x.program_name]));
  const student=st.data;
  let classroom="",school="";
  if(student.classroom_id){const c=await admin.from("classrooms").select("name,school_id").eq("id",student.classroom_id).maybeSingle();if(c.error)throw c.error;classroom=c.data?.name||"";if(c.data?.school_id){const d=await admin.from("schools").select("name").eq("id",c.data.school_id).maybeSingle();if(d.error)throw d.error;school=d.data?.name||""}}
  // Recheck scope immediately before responding; never return runtime tokens, notes, or raw program configurations.
  const [check,scope]=await Promise.all([admin.from("profiles").select("active,profile_view_only,caseload_only").eq("id",user.id).maybeSingle(),admin.from("provider_caseloads").select("student_id").eq("provider_user_id",user.id).eq("student_id",sid).eq("status","active").limit(1)]);
  if(check.error||scope.error||!check.data?.active||!check.data?.profile_view_only||!check.data?.caseload_only||!scope.data?.length)return reply({error:"Access changed."},403);
  delete student.classroom_id;
  return reply({student,classroom,school,goals:rows(g),services:rows(sv),assessments:rows(ass),programs:assignments.map((x:any)=>({name:names.get(x.program_id)||"Program",status:x.status,goal_percentage:x.goal_percentage}))});
 }catch(e){console.error("Profile viewer request failed",e);return reply({error:"Profile could not be loaded."},500)}
});
