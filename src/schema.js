// Shared data contract for the CSV importer and future Google Ads integration.
// This is an analysis checklist, not one GAQL query. Conditional or external data remains blank.
const auditSchema = [
['Identity','customer_id,account_name,account_currency,account_time_zone,report_start_date,report_end_date,click_definition,conversion_definition,attribution_window,export_status,reporting_level,record_id,campaign_id,campaign_name,ad_group_id,ad_group_name,ad_id,ad_name,entity_type,asset_group_id,asset_group_name'],
['Business and campaign','specific_product_or_service,desired_customer_action,target_cost_per_result,platform,campaign_type'],
['Campaign setup','conversion_location,conversion_action,primary_conversion_actions,secondary_conversion_actions,optimization_event,campaign_status,ad_status,start_date,end_date,ad_schedule,budget,bidding_strategy,bid_target,target_cpa,target_roas,placement_settings,network_settings,device_settings,attribution_settings'],
['Audience','target_locations,excluded_locations,location_targeting_settings,age,gender,language,interests,behaviours,audience_segments,customer_list_audiences,remarketing_audiences,similar_audiences,audience_exclusions,audience_expansion,estimated_audience_size'],
['Keywords','target_keywords,keyword_match_types,negative_keywords,search_terms,keyword_status,keyword_results,keyword_quality_score'],
['Creative','ad_format,headlines,descriptions,image_urls,video_urls,product_or_service_shown,offer,price_or_promotion,call_to_action,display_url,destination_url,additional_assets'],
['Visibility','impressions,unique_reach,frequency,cost,cpm,delivery_day_hour,delivery_location,delivery_audience,delivery_placement,delivery_device,impression_share,lost_impression_share_budget,lost_impression_share_rank,viewable_impressions,viewability_rate'],
['Engagement','clicks,interactions,link_clicks,outbound_clicks,ctr,cpc,reactions_likes,shares,saves,profile_page_visits,followers_gained,engagement_rate,cost_per_engagement'],
['Video','video_starts,video_views,video_view_rate,average_watch_time,total_watch_time,video_25_percent,video_50_percent,video_75_percent,video_completions,video_completion_rate,cost_per_video_view,video_clicks,video_conversions'],
['Destination','landing_page_views,page_loading_speed,mobile_usability,destination_errors,form_length,form_required_fields,form_starts,form_submissions,form_completion_rate,form_abandonment,phone_button_clicks,booking_starts,booking_completions,messaging_conversations,step_drop_off'],
['Conversions','conversions,conversions_by_action,total_leads,leads_by_source,conversion_rate,conversion_rate_denominator,cost_per_conversion,cost_per_lead,conversion_value,conversion_lag,click_through_conversions,view_through_conversions'],
['Calls','actual_calls,answered_calls,missed_calls,connected_calls,call_duration,call_duration_threshold,calls_meeting_threshold,qualified_calls,bookings_from_calls,sales_from_calls,cost_per_call,cost_per_qualified_call'],
['CRM outcomes','qualified_leads,unqualified_leads,appointments_booked,appointments_attended,quotes_issued,sales_jobs_won,lead_to_booking_rate,lead_to_sale_rate,revenue_per_lead'],
['Financial','cost_per_qualified_lead,cost_per_booking,cost_per_acquired_customer,cost_per_completed_job,attributed_revenue,average_sale_value,roas'],
['Reliability','tracking_tag_status,events_recorded,duplicate_event_handling,call_tracking_coverage,missing_data,data_last_updated,attribution_window,attribution_model,result_measurement_type']
].flatMap(([group,fields])=>fields.split(',').map(key=>({key,group})));
