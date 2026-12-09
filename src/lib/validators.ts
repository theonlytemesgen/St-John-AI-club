import { z } from "zod";
export const membershipSchema = z.object({
 full_name:z.string().trim().min(2).max(100), email:z.string().trim().email().max(254), grade:z.string().trim().min(1).max(30),
 interests:z.string().trim().min(2).max(500), skills:z.string().trim().max(500).optional().default(""), motivation:z.string().trim().min(20).max(2000), website:z.string().max(0).optional()
});
export const allowedTables = ["research","projects","events","team_members","announcements","resources","gallery","research_questions","achievements","website_settings"] as const;
export type ContentTable = typeof allowedTables[number];
export const contentFields: Record<ContentTable,string[]> = {
 research:["title","abstract","authors","category","status","publication_date","pdf_url","external_url","featured","visibility"],
 projects:["title","description","problem","solution","technologies","team_members","category","image_url","github_url","demo_url","status","featured","visibility"],
 events:["title","description","event_date","location","image_url","registration_url","status","visibility"],
 team_members:["name","position","biography","responsibilities","interests","image_url","display_order","is_visible"],
 announcements:["title","description","category","image_url","source_url","publication_date","status"],
 resources:["title","description","category","resource_url","resource_type","visibility"],
 gallery:["image_url","caption","category","event_date","visibility"],
 research_questions:["question","description","category","related_research_id","visibility"],
 achievements:["title","description","category","award_body","achievement_date","certificate_url","image_url","visibility"],
 website_settings:["setting_key","setting_value"]
};
