import { supabase } from "../../../../lib/supabase";
export async function getSchedules(){const {data,error}=await supabase.from("trip_schedules").select("id,title,start_date,end_date,price_per_person,quota,status,trip_product_id").order("start_date",{ascending:false});if(error)throw error;return data||[];}
export async function getPlans(){const {data,error}=await supabase.from("trip_cost_plans").select("*,trip_schedules(title,start_date,end_date)").order("updated_at",{ascending:false});if(error)throw error;return data||[];}
export async function loadPlan(id){
 const [p,i,f,r,af]=await Promise.all([
  supabase.from("trip_cost_plans").select("*").eq("id",id).single(),
  supabase.from("trip_cost_items").select("*").eq("cost_plan_id",id).order("sort_order"),
  supabase.from("trip_cost_fleet").select("*").eq("cost_plan_id",id).order("sort_order"),
  supabase.from("trip_cost_realizations").select("*").eq("cost_plan_id",id).maybeSingle(),
  supabase.from("trip_cost_actual_fleet").select("*").eq("cost_plan_id",id).order("created_at")
 ]);
 for(const x of [p,i,f,r,af])if(x.error)throw x.error;
 return {plan:p.data,items:i.data||[],fleet:f.data||[],realization:r.data,actualFleet:af.data||[]};
}
export async function createPlan(schedule,values){
 const {data,error}=await supabase.from("trip_cost_plans").insert({trip_schedule_id:schedule.id,target_pax:values.pax,group_capacity:values.groupCapacity,planned_group_count:Math.ceil(values.pax/values.groupCapacity),group_count_mode:"auto",duration_days:values.days,duration_nights:values.nights,margin_percent:values.margin,public_price_snapshot:Number(schedule.price_per_person)||0,status:"draft"}).select().single();
 if(error)throw error;return data;
}
export async function savePlan(plan){const {error}=await supabase.from("trip_cost_plans").update({target_pax:plan.target_pax,group_capacity:plan.group_capacity,planned_group_count:plan.planned_group_count,group_count_mode:plan.group_count_mode,duration_days:plan.duration_days,duration_nights:plan.duration_nights,margin_percent:plan.margin_percent,public_price_snapshot:plan.public_price_snapshot,status:plan.status}).eq("id",plan.id);if(error)throw error;}
export async function saveItem(item){const {data,error}=await supabase.from("trip_cost_items").upsert(item).select().single();if(error)throw error;return data;}
export async function deleteItem(id){const {error}=await supabase.from("trip_cost_items").delete().eq("id",id);if(error)throw error;}
export async function saveFleet(item){const {data,error}=await supabase.from("trip_cost_fleet").upsert(item).select().single();if(error)throw error;return data;}
export async function deleteFleet(id){const {error}=await supabase.from("trip_cost_fleet").delete().eq("id",id);if(error)throw error;}
export async function saveRealization(costPlanId,values){const {data,error}=await supabase.from("trip_cost_realizations").upsert({cost_plan_id:costPlanId,actual_pax:values.pax,actual_group_count:values.groups,actual_group_count_mode:values.groupMode,notes:values.notes}).select().single();if(error)throw error;return data;}
export async function calculateRemote(id){const {data,error}=await supabase.rpc("calculate_trip_cost",{p_cost_plan_id:id});if(error)throw error;return data;}
export async function saveSnapshot(id,type){const {data,error}=await supabase.rpc("save_trip_cost_snapshot",{p_cost_plan_id:id,p_snapshot_type:type});if(error)throw error;return data;}
