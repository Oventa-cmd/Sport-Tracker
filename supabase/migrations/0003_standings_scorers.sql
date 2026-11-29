-- Tabelle mit Teamdaten, je Wettbewerb (aktuelle Saison)
create view standing_view with (security_invoker = true) as
select s.competition_id, st.*, t.name, t.short_name, t.logo_url
from standing st
join season s on s.id = st.season_id and s.is_current
join team t on t.id = st.team_id;

-- Torjäger aus den gespeicherten Toren (ohne Eigentore), aktuelle Saison
create view top_scorer with (security_invoker = true) as
select s.competition_id, i.player, i.team_id, t.name as team_name, t.short_name, t.logo_url,
       count(*)::int as goals,
       count(*) filter (where i.type = 'penalty')::int as penalties
from event_incident i
join event e on e.id = i.event_id
join season s on s.id = e.season_id and s.is_current
join team t on t.id = i.team_id
where i.type in ('goal', 'penalty') and coalesce(trim(i.player), '') <> ''
group by s.competition_id, i.player, i.team_id, t.name, t.short_name, t.logo_url;
