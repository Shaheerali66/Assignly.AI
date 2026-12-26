import re
from datetime import date, datetime

DEFAULT_WEIGHTS = {
    "skillMatch": 0.40,
    "availability": 0.20,
    "workloadBalance": 0.15,
    "performance": 0.15,
    "experience": 0.10,
}

SKILL_ALIASES = {
    "React": ["reactjs", "react.js", "react js"],
    "Node.js": ["nodejs", "node js", "express", "express.js"],
    "JavaScript": ["javascript", "js", "es6"],
    "TypeScript": ["typescript", "ts"],
    "Vue.js": ["vuejs", "vue js", "vue"],
    "Angular": ["angularjs"],
    "MongoDB": ["mongodb", "mongo"],
    "PostgreSQL": ["postgresql", "postgres", "psql", "rds"],
    "AWS": ["amazon web services", "ec2", "s3", "lambda"],
    "Kubernetes": ["kubernetes", "k8s"],
    "GraphQL": ["graphql", "gql"],
    "REST API": ["rest api", "restful", "rest endpoint", "api endpoint", "endpoints"],
    "Machine Learning": ["machine learning", "ml model", "scikit", "deep learning"],
    "Data Analysis": ["data analysis", "analytics", "data visualization"],
    "UI/UX Design": ["ui/ux", "ui ux", "ux design", "ui design", "wireframe", "design system"],
    "D3.js": ["d3.js", "d3js", "d3"],
    "CSS": ["css3", "tailwind", "styling", "scss"],
    "NoSQL": ["nosql", "dynamodb"],
    "C#": ["c#", "csharp"],
    ".NET": [".net", "dotnet", "asp.net"],
    "CI/CD": ["ci/cd", "cicd", "github actions", "pipeline"],
    "Testing": ["qa", "unit test", "integration test", "jest", "cypress", "playwright", "automated testing"],
    "Cloud Computing": ["cloud infrastructure", "cloud deployment", "cloud computing"],
}

ROLE_MAP = {
    "react": "Frontend Developer",
    "javascript": "Frontend Developer",
    "typescript": "Frontend Developer",
    "vue.js": "Frontend Developer",
    "angular": "Frontend Developer",
    "css": "Frontend Developer",
    "d3.js": "Data Visualization",
    "node.js": "Backend Developer",
    "python": "Backend Developer",
    "postgresql": "Backend Developer",
    "mongodb": "Backend Developer",
    "graphql": "Backend Developer",
    "rest api": "Backend Developer",
    "aws": "Cloud/DevOps Engineer",
    "docker": "Cloud/DevOps Engineer",
    "kubernetes": "Cloud/DevOps Engineer",
    "ci/cd": "DevOps Engineer",
    "devops": "DevOps Engineer",
    "ui/ux design": "UI/UX Designer",
    "figma": "UI/UX Designer",
    "testing": "QA Engineer",
    "machine learning": "Data Scientist",
    "data analysis": "Data Scientist",
    "agile": "Project Coordinator",
    "scrum": "Project Coordinator",
}


def _term_pattern(term: str) -> re.Pattern:
    escaped = re.escape(term)
    return re.compile(rf"(?<![a-zA-Z0-9]){escaped}(?![a-zA-Z0-9])", re.IGNORECASE)


def extract_skills_from_text(
    title: str,
    description: str,
    known_skills: list[str],
    explicit_skills: list[str] | None = None,
) -> list[str]:
    corpus = f"{title or ''} {description or ''}"
    found: dict[str, str] = {}

    for s in explicit_skills or []:
        if s and s.strip():
            found[s.strip().lower()] = s.strip()

    for skill in known_skills:
        low = skill.lower()
        if low in found:
            continue
        candidates = [skill] + SKILL_ALIASES.get(skill, [])
        for term in candidates:
            if skill == "Go":
                if re.search(r"\b(?:Golang|Go\s+API|Go\s+service)\b", corpus):
                    found[low] = skill
                    break
                continue
            if _term_pattern(term).search(corpus):
                found[low] = skill
                break

    return list(found.values())


def calculate_skill_match(employee_skills: list[dict], required_skills: list[str]) -> int:
    if not required_skills:
        return 100
    emp_map = {s["name"].lower(): s["proficiency"] for s in employee_skills}
    total_match = 0
    matched = 0
    for req in required_skills:
        prof = emp_map.get(req.lower())
        if prof is not None:
            total_match += prof
            matched += 1
    if matched == 0:
        return 0
    coverage_bonus = (matched / len(required_skills)) * 100
    proficiency_avg = total_match / matched
    return round((coverage_bonus * 0.4) + (proficiency_avg * 0.6))


def calculate_availability_score(employee: dict) -> int:
    if employee.get("leaveStatus") == "On Leave" or employee.get("status") == "on_leave":
        return 0
    avail = employee.get("availability", 50)
    if employee.get("leaveStatus") == "Partial":
        avail = round(avail * 0.5)
    return max(0, min(100, int(avail)))


def calculate_workload_score(employee: dict) -> int:
    workload = employee.get("workload", 50)
    if workload <= 30:
        return 100
    if workload <= 50:
        return 90
    if workload <= 70:
        return 70
    if workload <= 85:
        return 40
    return 10


def calculate_performance_score(employee: dict) -> int:
    perf = employee.get("performance") or {}
    return round(float(perf.get("overall", 70)))


def calculate_experience_score(employee: dict) -> int:
    base = min(100, int(employee.get("similarTasksCompleted", 0)) * 25)
    years_bonus = min(20, int(employee.get("experience", 0)) * 4)
    return min(100, base + years_bonus)


def calculate_match_score(employee: dict, task: dict, weights: dict | None = None) -> dict:
    w = weights or DEFAULT_WEIGHTS
    skill_match = calculate_skill_match(employee.get("skills", []), task.get("requiredSkills", []))
    availability = calculate_availability_score(employee)
    workload = calculate_workload_score(employee)
    performance = calculate_performance_score(employee)
    experience = calculate_experience_score(employee)

    final_score = round(
        skill_match * float(w.get("skillMatch", 0.40))
        + availability * float(w.get("availability", 0.20))
        + workload * float(w.get("workloadBalance", 0.15))
        + performance * float(w.get("performance", 0.15))
        + experience * float(w.get("experience", 0.10))
    )

    return {
        "finalScore": min(99, max(0, final_score)),
        "breakdown": {
            "skillMatch": skill_match,
            "availability": availability,
            "workloadBalance": workload,
            "performance": performance,
            "experience": experience,
        },
    }


def _generate_tags(employee: dict, score: dict) -> list[dict]:
    b = score["breakdown"]
    tags = []
    if employee.get("leaveStatus") == "On Leave":
        tags.append({"label": "On Leave", "type": "warning"})
    if b["skillMatch"] >= 85:
        tags.append({"label": "High Skill Match", "type": "positive"})
    if b["availability"] >= 80:
        tags.append({"label": "Available", "type": "positive"})
    if b["workloadBalance"] >= 80:
        tags.append({"label": "Low Workload", "type": "positive"})
    if b["workloadBalance"] < 50:
        tags.append({"label": "High Workload", "type": "warning"})
    if b["experience"] >= 70:
        tags.append({"label": "Experienced", "type": "positive"})
    if b["skillMatch"] < 60:
        tags.append({"label": "Learning Curve", "type": "neutral"})
    return tags


def _generate_explanation(employee: dict, task: dict, score: dict) -> list[str]:
    b = score["breakdown"]
    reasons = []
    if employee.get("leaveStatus") == "On Leave":
        reasons.append("Currently on approved leave — unavailable for immediate assignment.")
    if b["skillMatch"] >= 85:
        emp_skill_names = {s["name"].lower() for s in employee.get("skills", [])}
        matched = [rs for rs in task.get("requiredSkills", []) if rs.lower() in emp_skill_names]
        if matched:
            reasons.append(f"Strong skill match — proficient in {', '.join(matched[:3])}.")
    if b["availability"] >= 80:
        reasons.append(f"Currently available with {employee.get('availability', 0)}% capacity.")
    if b["workloadBalance"] >= 70:
        reasons.append(f"Balanced workload at {employee.get('workload', 0)}% — can accommodate this task.")
    if b["performance"] >= 85:
        overall = round(float((employee.get("performance") or {}).get("overall", 0)))
        reasons.append(f"High performance track record with {overall}% overall score.")
    if int(employee.get("similarTasksCompleted", 0)) > 0:
        reasons.append(f"Completed {employee['similarTasksCompleted']} similar tasks successfully.")
    if not reasons:
        reasons.append("Meets basic requirements for this task.")
    return reasons


def rank_candidates(
    employees: list[dict],
    task: dict,
    weights: dict | None = None,
    exclude_on_leave: bool = False,
) -> list[dict]:
    candidates = []
    for emp in employees:
        if emp.get("status") == "deactivated":
            continue
        if exclude_on_leave and emp.get("leaveStatus") == "On Leave":
            continue
        score = calculate_match_score(emp, task, weights)
        candidates.append(
            {
                "employee": emp,
                **score,
                "tags": _generate_tags(emp, score),
                "explanation": _generate_explanation(emp, task, score),
            }
        )
    return sorted(candidates, key=lambda c: c["finalScore"], reverse=True)


def determine_assignment_type(task: dict) -> dict:
    hours = float(task.get("estimatedHours") or 8)
    skills = task.get("requiredSkills") or []
    priority = task.get("priority") or "Medium"

    team_score = 0
    reasoning = []

    if hours > 80:
        team_score += 40
        reasoning.append(f"High effort ({hours:g}h) strongly suggests team collaboration.")
    elif hours > 40:
        team_score += 25
        reasoning.append(f"Moderate effort ({hours:g}h) may benefit from team distribution.")
    elif hours > 24:
        team_score += 10
        reasoning.append(f"Effort level ({hours:g}h) is manageable by an individual.")

    if len(skills) >= 5:
        team_score += 35
        reasoning.append(f"High skill diversity ({len(skills)} skills) requires multiple specialists.")
    elif len(skills) >= 4:
        team_score += 20
        reasoning.append(f"Diverse skill set ({len(skills)} skills) may benefit from specialization.")
    elif len(skills) >= 3:
        team_score += 8

    if priority == "Critical":
        team_score += 15
        reasoning.append("Critical priority — team assignment reduces delivery risk.")
    elif priority == "High" and hours > 30:
        team_score += 10
        reasoning.append("High priority with significant effort benefits from parallel work.")

    threshold = 40
    rec_type = "team" if team_score >= threshold else "individual"
    confidence = (
        min(95, 60 + team_score)
        if rec_type == "team"
        else min(95, 60 + (threshold - team_score) * 2)
    )

    if rec_type == "individual" and not reasoning:
        reasoning.append("Task scope and skill requirements are well-suited for individual assignment.")

    return {"type": rec_type, "confidence": confidence, "reasoning": reasoning, "teamScore": team_score}


def analyze_task(task: dict, known_skills: list[str] | None = None) -> dict:
    extracted = (
        extract_skills_from_text(
            task.get("title", ""),
            task.get("description", ""),
            known_skills,
            task.get("requiredSkills") or [],
        )
        if known_skills
        else list(task.get("requiredSkills") or [])
    )

    task_with_skills = {**task, "requiredSkills": extracted}
    hours = float(task.get("estimatedHours") or 8)
    priority = task.get("priority") or "Medium"

    difficulty = "Medium"
    if len(extracted) >= 4 or hours > 30:
        difficulty = "Hard"
    elif len(extracted) <= 2 and hours <= 10:
        difficulty = "Easy"

    type_res = determine_assignment_type(task_with_skills)
    urgency_map = {"Critical": "Immediate", "High": "High", "Medium": "Standard", "Low": "Low"}

    return {
        "extractedSkills": extracted,
        "difficulty": difficulty,
        "estimatedEffort": f"{hours:g} hours",
        "priority": priority,
        "urgency": urgency_map.get(priority, "Standard"),
        "recommendedType": type_res["type"],
        "typeConfidence": type_res["confidence"],
        "typeReasoning": type_res["reasoning"],
        "confidence": min(95, 70 + len(extracted) * 5),
    }


def _generate_lead_reasons(emp: dict) -> list[str]:
    reasons = []
    if (emp.get("leadershipScore") or 0) >= 80:
        reasons.append("Strong leadership track record")
    if (emp.get("experience") or 0) >= 5:
        reasons.append(f"{emp['experience']} years of experience")
    if ((emp.get("performance") or {}).get("overall") or 0) >= 88:
        reasons.append("Consistently high performance")
    if (emp.get("availability") or 0) >= 70:
        reasons.append("Good availability for coordination")
    if (emp.get("similarTasksCompleted") or 0) >= 3:
        reasons.append("Experience with similar projects")
    if not reasons:
        reasons.append("Best available candidate for leadership role")
    return reasons


def suggest_team_lead(members: list[dict]) -> dict | None:
    best_lead = None
    best_score = -1.0
    for m in members:
        emp = m["employee"]
        leadership = emp.get("leadershipScore", 50)
        experience = emp.get("experience", 1)
        performance = (emp.get("performance") or {}).get("overall", 70)
        availability = calculate_availability_score(emp)
        lead_score = leadership * 0.40 + experience * 8 * 0.20 + performance * 0.25 + availability * 0.15
        if lead_score > best_score:
            best_score = lead_score
            best_lead = {
                "employeeId": emp["id"],
                "employee": emp,
                "leadScore": round(lead_score),
                "reasons": _generate_lead_reasons(emp),
            }
    return best_lead


def calculate_team_score(members: list[dict], task: dict) -> dict:
    required_skills = task.get("requiredSkills") or []
    covered = set()
    for m in members:
        emp_skills = {s["name"].lower() for s in m["employee"].get("skills", [])}
        for req in required_skills:
            if req.lower() in emp_skills:
                covered.add(req.lower())

    skill_coverage = round((len(covered) / len(required_skills)) * 100) if required_skills else 100
    avg_workload = round(sum(m["employee"].get("workload", 50) for m in members) / len(members))
    avg_availability = round(sum(calculate_availability_score(m["employee"]) for m in members) / len(members))
    avg_performance = round(sum((m["employee"].get("performance") or {}).get("overall", 70) for m in members) / len(members))

    overall_score = min(
        99,
        round(
            skill_coverage * 0.35
            + (100 - avg_workload) * 0.20
            + avg_availability * 0.20
            + avg_performance * 0.25
        ),
    )

    risk_level = "Low"
    if skill_coverage < 70 or avg_workload > 80:
        risk_level = "High"
    elif skill_coverage < 85 or avg_workload > 65:
        risk_level = "Medium"

    return {
        "overallScore": overall_score,
        "skillCoverage": skill_coverage,
        "avgWorkload": avg_workload,
        "avgAvailability": avg_availability,
        "avgPerformance": avg_performance,
        "riskLevel": risk_level,
    }


def _build_team(slot_candidates: list[dict], all_employees: list[dict], target_size: int, task: dict, weights: dict | None):
    selected: dict[str, dict] = {}
    for slot in slot_candidates:
        for cand in slot["candidates"]:
            emp = cand["employee"]
            if emp["id"] not in selected:
                selected[emp["id"]] = {
                    "employee": emp,
                    "roles": [slot["role"]],
                    "skills": [slot["skill"]],
                    "score": cand["slotScore"],
                }
                break
            elif len(selected) < target_size:
                existing = selected[emp["id"]]
                if slot["role"] not in existing["roles"]:
                    existing["roles"].append(slot["role"])
                    existing["skills"].append(slot["skill"])
                    existing["score"] = max(existing["score"], cand["slotScore"])
                break
        if len(selected) >= target_size:
            break

    if len(selected) < target_size:
        remaining = sorted(
            [
                {"employee": e, "score": calculate_match_score(e, task, weights)["finalScore"]}
                for e in all_employees
                if e["id"] not in selected
            ],
            key=lambda r: r["score"],
            reverse=True,
        )
        for r in remaining:
            if len(selected) >= target_size:
                break
            selected[r["employee"]["id"]] = {
                "employee": r["employee"],
                "roles": [r["employee"].get("title", "Member").split(" ")[0]],
                "skills": [],
                "score": r["score"],
            }

    members = list(selected.values())[:target_size]
    if not members:
        return None

    metrics = calculate_team_score(members, task)
    lead = suggest_team_lead(members)

    return {
        "size": len(members),
        "members": [
            {
                "employeeId": m["employee"]["id"],
                "employee": m["employee"],
                "role": " / ".join(m["roles"]),
                "skills": m["skills"],
                "individualScore": round(m["score"]),
            }
            for m in members
        ],
        **metrics,
        "suggestedLead": lead,
    }


def generate_team_recommendations(employees: list[dict], task: dict, weights: dict | None = None) -> list[dict]:
    active_emps = [e for e in employees if e.get("status") != "deactivated" and e.get("leaveStatus") != "On Leave"]
    skills = task.get("requiredSkills") or []
    slot_candidates = []

    for skill in skills:
        role = ROLE_MAP.get(skill.lower(), "Specialist")
        ranked = []
        for emp in active_emps:
            match = next((s for s in emp.get("skills", []) if s["name"].lower() == skill.lower()), None)
            if match:
                prof = match["proficiency"]
                slot_score = prof * 0.5 + calculate_workload_score(emp) * 0.25 + calculate_availability_score(emp) * 0.25
                ranked.append({"employee": emp, "proficiency": prof, "slotScore": slot_score, "role": role, "skill": skill})
        ranked.sort(key=lambda c: c["slotScore"], reverse=True)
        slot_candidates.append({"skill": skill, "role": role, "candidates": ranked})

    configs = [
        (3, "Compact Team", "Efficient team with combined expertise"),
        (4, "Balanced Team", "Well-rounded team with good specialization"),
        (5, "Full Coverage Team", "Complete team with dedicated specialists"),
    ]
    teams = []
    for size, label, desc in configs:
        t = _build_team(slot_candidates, active_emps, size, task, weights)
        if t:
            teams.append({**t, "label": label, "description": desc})
    return teams


def _parse_deadline(deadline_val) -> date | None:
    if not deadline_val:
        return None
    if isinstance(deadline_val, date) and not isinstance(deadline_val, datetime):
        return deadline_val
    if isinstance(deadline_val, datetime):
        return deadline_val.date()
    try:
        return date.fromisoformat(str(deadline_val)[:10])
    except ValueError:
        return None


def calculate_risk_level(task: dict) -> str:
    if not task.get("deadline") or task.get("status") == "Completed":
        return "Low"
    deadline = _parse_deadline(task["deadline"])
    if not deadline:
        return "Low"

    days_remaining = (deadline - date.today()).days
    progress_pct = int(task.get("progress") or 0)
    expected_progress = max(0, 100 - (days_remaining / 14) * 100)

    if days_remaining < 0:
        return "High"
    if days_remaining <= 2 and progress_pct < 80:
        return "High"
    if days_remaining <= 5 and progress_pct < 50:
        return "High"
    if days_remaining <= 7 and progress_pct < 30:
        return "Medium"
    if progress_pct < expected_progress - 20:
        return "Medium"
    return "Low"


def get_risk_explanation(task: dict) -> str:
    risk = calculate_risk_level(task)
    deadline = _parse_deadline(task.get("deadline"))
    days_remaining = (deadline - date.today()).days if deadline else 999
    progress = int(task.get("progress") or 0)

    if risk == "High":
        if days_remaining < 0:
            return "Task is past its deadline."
        if days_remaining <= 2:
            return f"Only {days_remaining} day(s) remaining with {progress}% progress."
        return f"Progress ({progress}%) is significantly behind schedule."
    if risk == "Medium":
        return f"Progress may need attention — {progress}% complete with {days_remaining} days remaining."
    return "Task is on track."


def simulate_what_if(employee: dict, task: dict, weights: dict | None = None) -> dict:
    score = calculate_match_score(employee, task, weights)
    est_hours = float(task.get("estimatedHours") or 8)
    capacity = max(1, int(employee.get("capacity") or 40))
    new_workload = min(100, int(employee.get("workload", 0)) + round((est_hours / capacity) * 100))
    capacity_remaining = max(0, 100 - new_workload)

    if new_workload > 85:
        deadline_risk = "High"
        recommendation = "Not recommended — would overload this employee"
    elif new_workload > 70:
        deadline_risk = "Medium"
        recommendation = "Proceed with caution — monitor workload closely"
    else:
        deadline_risk = "Low"
        recommendation = "Recommended — good fit with balanced workload"

    timeliness = float((employee.get("performance") or {}).get("timeliness", 80))
    success_prob = max(
        30,
        min(98, round(score["finalScore"] * 0.4 + (100 - new_workload) * 0.4 + timeliness * 0.2)),
    )

    return {
        "employee": employee,
        "matchScore": score["finalScore"],
        "projectedWorkload": new_workload,
        "capacityRemaining": capacity_remaining,
        "deadlineSuccessProbability": success_prob,
        "riskLevel": deadline_risk,
        "recommendation": recommendation,
    }