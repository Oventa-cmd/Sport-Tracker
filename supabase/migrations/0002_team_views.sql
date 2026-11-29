-- Alle Teams je Wettbewerb (aktuelle Saison), abgeleitet aus den Spielen
create view competition_team with (security_invoker = true) as
select distinct s.competition_id, t.id, t.name, t.short_name, t.logo_url, t.kind
from event_participant p
join event e on e.id = p.event_id
join season s on s.id = e.season_id and s.is_current
join team t on t.id = p.team_id;

-- Spiele eines Teams schnell finden
create view team_event with (security_invoker = true) as
select p.team_id, v.*
from event_participant p
join event_view v on v.id = p.event_id;
