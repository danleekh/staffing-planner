export namespace backend {
	
	export class BarData {
	    InitiativeID: string;
	    AllocationPct: number;
	
	    static createFrom(source: any = {}) {
	        return new BarData(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.InitiativeID = source["InitiativeID"];
	        this.AllocationPct = source["AllocationPct"];
	    }
	}
	export class Cell {
	    Week: string;
	    Span: number;
	    HasBar: boolean;
	    Bars: BarData[];
	
	    static createFrom(source: any = {}) {
	        return new Cell(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Week = source["Week"];
	        this.Span = source["Span"];
	        this.HasBar = source["HasBar"];
	        this.Bars = this.convertValues(source["Bars"], BarData);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class CreateAllocationRequest {
	    initiativeId: string;
	    teamId: string;
	    startWeek: string;
	    durationWeeks: number;
	    allocationPct: number;
	
	    static createFrom(source: any = {}) {
	        return new CreateAllocationRequest(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.initiativeId = source["initiativeId"];
	        this.teamId = source["teamId"];
	        this.startWeek = source["startWeek"];
	        this.durationWeeks = source["durationWeeks"];
	        this.allocationPct = source["allocationPct"];
	    }
	}
	export class Engineer {
	    ID: string;
	    Name: string;
	    CapacityName: string;
	    SPPerWeek: number;
	    Competencies: string[];
	    TeamID: string;
	
	    static createFrom(source: any = {}) {
	        return new Engineer(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.ID = source["ID"];
	        this.Name = source["Name"];
	        this.CapacityName = source["CapacityName"];
	        this.SPPerWeek = source["SPPerWeek"];
	        this.Competencies = source["Competencies"];
	        this.TeamID = source["TeamID"];
	    }
	}
	export class EngineerInfo {
	    ID: string;
	    Name: string;
	    CapacityName: string;
	    SPPerWeek: number;
	    Competencies: string[];
	    TeamID: string;
	    TeamName: string;
	
	    static createFrom(source: any = {}) {
	        return new EngineerInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.ID = source["ID"];
	        this.Name = source["Name"];
	        this.CapacityName = source["CapacityName"];
	        this.SPPerWeek = source["SPPerWeek"];
	        this.Competencies = source["Competencies"];
	        this.TeamID = source["TeamID"];
	        this.TeamName = source["TeamName"];
	    }
	}
	export class InitiativeBar {
	    InitiativeID: string;
	    InitiativeName: string;
	    InitiativeTotalSP: number;
	    InitiativeStartWeek: string;
	    InitiativeEndWeek: string;
	    InitiativeDuration: number;
	    AssignmentStartWeek: string;
	    AssignmentEndWeek: string;
	    AssignmentDuration: number;
	    AllocationPct: number;
	    OffsetFromStart: number;
	    OffsetFromEnd: number;
	    AllocatedSPPerWeek: number;
	    TotalAllocatedSP: number;
	
	    static createFrom(source: any = {}) {
	        return new InitiativeBar(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.InitiativeID = source["InitiativeID"];
	        this.InitiativeName = source["InitiativeName"];
	        this.InitiativeTotalSP = source["InitiativeTotalSP"];
	        this.InitiativeStartWeek = source["InitiativeStartWeek"];
	        this.InitiativeEndWeek = source["InitiativeEndWeek"];
	        this.InitiativeDuration = source["InitiativeDuration"];
	        this.AssignmentStartWeek = source["AssignmentStartWeek"];
	        this.AssignmentEndWeek = source["AssignmentEndWeek"];
	        this.AssignmentDuration = source["AssignmentDuration"];
	        this.AllocationPct = source["AllocationPct"];
	        this.OffsetFromStart = source["OffsetFromStart"];
	        this.OffsetFromEnd = source["OffsetFromEnd"];
	        this.AllocatedSPPerWeek = source["AllocatedSPPerWeek"];
	        this.TotalAllocatedSP = source["TotalAllocatedSP"];
	    }
	}
	export class EngineerRow {
	    Engineer: EngineerInfo;
	    InitiativeBars: InitiativeBar[];
	
	    static createFrom(source: any = {}) {
	        return new EngineerRow(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Engineer = this.convertValues(source["Engineer"], EngineerInfo);
	        this.InitiativeBars = this.convertValues(source["InitiativeBars"], InitiativeBar);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class WeeklyTotal {
	    Week: string;
	    AllocationPct: number;
	    TotalSP: number;
	
	    static createFrom(source: any = {}) {
	        return new WeeklyTotal(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Week = source["Week"];
	        this.AllocationPct = source["AllocationPct"];
	        this.TotalSP = source["TotalSP"];
	    }
	}
	export class EngineerTotal {
	    TotalSP: number;
	    AverageAllocation: number;
	    WeeksWithWork: number;
	
	    static createFrom(source: any = {}) {
	        return new EngineerTotal(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.TotalSP = source["TotalSP"];
	        this.AverageAllocation = source["AverageAllocation"];
	        this.WeeksWithWork = source["WeeksWithWork"];
	    }
	}
	export class TeamInfo {
	    ID: string;
	    Name: string;
	    LeadEngineerID?: string;
	    MemberIDs: string[];
	
	    static createFrom(source: any = {}) {
	        return new TeamInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.ID = source["ID"];
	        this.Name = source["Name"];
	        this.LeadEngineerID = source["LeadEngineerID"];
	        this.MemberIDs = source["MemberIDs"];
	    }
	}
	export class EngineerScheduleView {
	    Weeks: string[];
	    Engineers: EngineerInfo[];
	    Teams: TeamInfo[];
	    EngineerRows: EngineerRow[];
	    EngineerTotals: Record<string, EngineerTotal>;
	    WeeklyTotals: WeeklyTotal[];
	
	    static createFrom(source: any = {}) {
	        return new EngineerScheduleView(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Weeks = source["Weeks"];
	        this.Engineers = this.convertValues(source["Engineers"], EngineerInfo);
	        this.Teams = this.convertValues(source["Teams"], TeamInfo);
	        this.EngineerRows = this.convertValues(source["EngineerRows"], EngineerRow);
	        this.EngineerTotals = this.convertValues(source["EngineerTotals"], EngineerTotal, true);
	        this.WeeklyTotals = this.convertValues(source["WeeklyTotals"], WeeklyTotal);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	export class Initiative {
	    ID: string;
	    Name: string;
	    PlannedStart: string;
	    PlannedEnd: string;
	    HardStart?: string;
	    HardDeadline?: string;
	    TotalStoryPts: number;
	
	    static createFrom(source: any = {}) {
	        return new Initiative(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.ID = source["ID"];
	        this.Name = source["Name"];
	        this.PlannedStart = source["PlannedStart"];
	        this.PlannedEnd = source["PlannedEnd"];
	        this.HardStart = source["HardStart"];
	        this.HardDeadline = source["HardDeadline"];
	        this.TotalStoryPts = source["TotalStoryPts"];
	    }
	}
	
	export class InitiativeCell {
	    Week: string;
	    Span: number;
	    HasEngineers: boolean;
	    EngineerIDs: string[];
	    Allocations: Record<string, number>;
	
	    static createFrom(source: any = {}) {
	        return new InitiativeCell(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Week = source["Week"];
	        this.Span = source["Span"];
	        this.HasEngineers = source["HasEngineers"];
	        this.EngineerIDs = source["EngineerIDs"];
	        this.Allocations = source["Allocations"];
	    }
	}
	export class InitiativeRow {
	    Initiative: Initiative;
	    Cells: InitiativeCell[];
	
	    static createFrom(source: any = {}) {
	        return new InitiativeRow(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Initiative = this.convertValues(source["Initiative"], Initiative);
	        this.Cells = this.convertValues(source["Cells"], InitiativeCell);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class InitiativesPage {
	    Weeks: string[];
	    Rows: InitiativeRow[];
	    Engineers: Record<string, Engineer>;
	
	    static createFrom(source: any = {}) {
	        return new InitiativesPage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Weeks = source["Weeks"];
	        this.Rows = this.convertValues(source["Rows"], InitiativeRow);
	        this.Engineers = this.convertValues(source["Engineers"], Engineer, true);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Row {
	    Engineer: Engineer;
	    Cells: Cell[];
	
	    static createFrom(source: any = {}) {
	        return new Row(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Engineer = this.convertValues(source["Engineer"], Engineer);
	        this.Cells = this.convertValues(source["Cells"], Cell);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class SchedulePage {
	    Weeks: string[];
	    Rows: Row[];
	    Initiatives: Record<string, Initiative>;
	
	    static createFrom(source: any = {}) {
	        return new SchedulePage(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.Weeks = source["Weeks"];
	        this.Rows = this.convertValues(source["Rows"], Row);
	        this.Initiatives = this.convertValues(source["Initiatives"], Initiative, true);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	

}

