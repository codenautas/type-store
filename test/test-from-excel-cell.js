"use strict";

var bestGlobals = require('best-globals');
var changing = bestGlobals.changing;
var discrepances = require('discrepances');
var assert = require('assert');
var TypeStore = require("../type-store.js");

function toYmd(date){
    return date.toYmd();
}

function toYmdHmsM(datetime){
    return datetime.toYmdHmsM();
}

function typeAndText(value){
    return [typeof value, String(value)];
}

// opts: {typeName, cell, expected, show?} or {typeName, cell, expectedError}
function testCell(opts){
    return function(){
        var typer = TypeStore.typerFrom({typeName:opts.typeName});
        if(opts.expectedError){
            assert.throws(function(){
                typer.fromExcelCell(opts.cell);
            }, opts.expectedError);
        }else{
            var obtained = typer.fromExcelCell(opts.cell);
            discrepances.showAndThrow(opts.show?opts.show(obtained):obtained, opts.expected);
        }
    };
}

describe("fromExcelCell", function(){
    var previousLocale;
    var previousMessages;
    before(function(){
        previousLocale = TypeStore.locale;
        previousMessages = TypeStore.messages;
        TypeStore.locale = changing({},TypeStore.i18n.locale.es);
        TypeStore.messages = changing({},TypeStore.i18n.messages.es);
    });
    after(function(){
        TypeStore.locale = previousLocale;
        TypeStore.messages = previousMessages;
    });
    describe("text", function(){
        it('takes the text', testCell({typeName:'text', cell:{v:'hola', w:'hola', t:'s'}, expected:'hola'}));
        it('takes what a number shows', testCell({typeName:'text', cell:{v:12.5, w:'12,50', t:'n'}, expected:'12,50'}));
        it('takes an empty text', testCell({typeName:'text', cell:{v:'', w:'', t:'s'}, expected:''}));
        it('takes a cell without text as undefined', testCell({typeName:'text', cell:{v:null, w:undefined, t:'s'}, expected:undefined}));
    });
    describe("boolean", function(){
        it('takes a text that starts with n as false', testCell({typeName:'boolean', cell:{v:'No', w:'No', t:'s'}, expected:false}));
        it('takes a text that starts with s as true', testCell({typeName:'boolean', cell:{v:'Sí', w:'Sí', t:'s'}, expected:true}));
        it('takes any other text as true', testCell({typeName:'boolean', cell:{v:'x', w:'x', t:'s'}, expected:true}));
        it('takes the text 0 as false', testCell({typeName:'boolean', cell:{v:'0', w:'0', t:'s'}, expected:false}));
        it('takes the number 2 as false', testCell({typeName:'boolean', cell:{v:2, w:'2', t:'n'}, expected:false}));
        it('takes the number 1 as true', testCell({typeName:'boolean', cell:{v:1, w:'1', t:'n'}, expected:true}));
        it('takes a true cell by what it shows', testCell({typeName:'boolean', cell:{v:true, w:'TRUE', t:'b'}, expected:true}));
        it('takes a false cell by what it shows', testCell({typeName:'boolean', cell:{v:false, w:'FALSE', t:'b'}, expected:false}));
        it('takes a text that starts with 2 as false', testCell({typeName:'boolean', cell:{v:'2024-01-15', w:'2024-01-15', t:'s'}, expected:false}));
        it('takes an empty text as null', testCell({typeName:'boolean', cell:{v:'', w:'', t:'s'}, expected:null}));
        it('takes a blank text as null', testCell({typeName:'boolean', cell:{v:' ', w:' ', t:'s'}, expected:null}));
    });
    describe("integer", function(){
        it('takes what the number shows', testCell({typeName:'integer', cell:{v:1234, w:'1234', t:'n'}, expected:1234}));
        it('rejects a number shown with thousands separator', testCell({typeName:'integer', cell:{v:1234, w:'1,234', t:'n'}, expectedError:/invalid integer/}));
        it('takes a text with spaces around', testCell({typeName:'integer', cell:{v:' 42 ', w:' 42 ', t:'s'}, expected:42}));
        it('rejects a number with decimals', testCell({typeName:'integer', cell:{v:1.5, w:'1.5', t:'n'}, expectedError:/invalid integer/}));
        it('rejects a number out of range', testCell({typeName:'integer', cell:{v:3000000000, w:'3000000000', t:'n'}, expectedError:/value out of range/}));
        it('takes an empty text as null', testCell({typeName:'integer', cell:{v:'', w:'', t:'s'}, expected:null}));
        it('rejects a text that is not a number', testCell({typeName:'integer', cell:{v:'abc', w:'abc', t:'s'}, expectedError:/invalid integer/}));
    });
    describe("bigint", function(){
        it('takes the maximum as a Big', testCell({typeName:'bigint', cell:{v:'9223372036854775807', w:'9223372036854775807', t:'s'}, expected:['object', '9223372036854775807'], show:typeAndText}));
        it('rejects a number out of range', testCell({typeName:'bigint', cell:{v:'123456789012345678901', w:'123456789012345678901', t:'s'}, expectedError:/value out of range/}));
        it('takes a number', testCell({typeName:'bigint', cell:{v:1234567890123, w:'1234567890123', t:'n'}, expected:1234567890123}));
    });
    describe("double", function(){
        it('takes a text with decimal comma', testCell({typeName:'double', cell:{v:'1,5', w:'1,5', t:'s'}, expected:1.5}));
        it('takes what the number shows and not the number', testCell({typeName:'double', cell:{v:0.125, w:'0.13', t:'n'}, expected:0.13}));
        it('takes a text that is not a number as NaN', testCell({typeName:'double', cell:{v:'abc', w:'abc', t:'s'}, expected:'NaN', show:String}));
        it('takes a text with both separators as NaN', testCell({typeName:'double', cell:{v:'1.234,5', w:'1.234,5', t:'s'}, expected:'NaN', show:String}));
        it('takes an empty text as 0', testCell({typeName:'double', cell:{v:'', w:'', t:'s'}, expected:0}));
    });
    describe("decimal", function(){
        it('takes a number as a Big', testCell({typeName:'decimal', cell:{v:12.5, w:'12,50', t:'n'}, expected:['object', '12.5'], show:typeAndText}));
        it('takes a big number as a Big', testCell({typeName:'decimal', cell:{v:123456789012, w:'123456789012', t:'n'}, expected:['object', '123456789012'], show:typeAndText}));
        it('takes a text changing its decimal comma', testCell({typeName:'decimal', cell:{v:'12,5', w:'12,5', t:'s'}, expected:['string', '12.5'], show:typeAndText}));
        it('changes every comma of a text', testCell({typeName:'decimal', cell:{v:'1.234,5', w:'1.234,5', t:'s'}, expected:['string', '1.234.5'], show:typeAndText}));
        it('takes a text that is not a number as it is', testCell({typeName:'decimal', cell:{v:'abc', w:'abc', t:'s'}, expected:['string', 'abc'], show:typeAndText}));
        it('takes an empty cell as null', testCell({typeName:'decimal', cell:{v:null, w:'', t:'s'}, expected:null}));
    });
    describe("date", function(){
        it('takes the serial', testCell({typeName:'date', cell:{v:45306, w:'15/01/2024', t:'n'}, expected:'2024-01-15', show:toYmd}));
        it('takes the serial 1 as the first day', testCell({typeName:'date', cell:{v:1, w:'', t:'n'}, expected:'1900-01-01', show:toYmd}));
        it('takes the serial 60, a day that never was, as the next day', testCell({typeName:'date', cell:{v:60, w:'', t:'n'}, expected:'1900-03-01', show:toYmd}));
        it('takes the serial 61', testCell({typeName:'date', cell:{v:61, w:'', t:'n'}, expected:'1900-03-01', show:toYmd}));
        it('takes an ISO text', testCell({typeName:'date', cell:{v:'2026-12-23', w:'2026-12-23', t:'s'}, expected:'2026-12-23', show:toYmd}));
        it('takes a local text', testCell({typeName:'date', cell:{v:'23/12/2026', w:'23/12/2026', t:'s'}, expected:'2026-12-23', show:toYmd}));
        it('rejects a local text in another order', testCell({typeName:'date', cell:{v:'12/23/2026', w:'12/23/2026', t:'s'}, expectedError:/invalid date 12\/23\/2026/}));
        it('rejects a text that is not a date, telling it', testCell({typeName:'date', cell:{v:'no es fecha', w:'no es fecha', t:'s'}, expectedError:/invalid date no es fecha/}));
        it('takes a text with a number as a serial', testCell({typeName:'date', cell:{v:'45306', w:'45306', t:'s'}, expected:'2024-01-15', show:toYmd}));
        it('takes an empty cell as null', testCell({typeName:'date', cell:{v:null, w:'', t:'s'}, expected:null}));
        it('takes an empty text as the serial 0', testCell({typeName:'date', cell:{v:'', w:'', t:'s'}, expected:'1899-12-31', show:toYmd}));
    });
    describe("interval", function(){
        it('takes the number as days', testCell({typeName:'interval', cell:{v:1.25, w:'30:00', t:'n'}, expected:'1D 6:00:00'}));
        it('takes a fraction of a day', testCell({typeName:'interval', cell:{v:0.4375, w:'10:30', t:'n'}, expected:'10:30:00'}));
        it('takes an empty cell as null', testCell({typeName:'interval', cell:{v:null, w:'', t:'s'}, expected:null}));
        it('does not read a text', testCell({typeName:'interval', cell:{v:'1:30', w:'1:30', t:'s'}, expected:'NaN:NaN:NaN.NaN'}));
    });
    describe("timestamp", function(){
        it('takes an ISO text', testCell({typeName:'timestamp', cell:{v:'2024-01-15 10:30:00', w:'2024-01-15 10:30:00', t:'s'}, expected:'2024-01-15 10:30:00.000', show:toYmdHmsM}));
        it('takes an ISO date as its midnight', testCell({typeName:'timestamp', cell:{v:'2024-01-15', w:'2024-01-15', t:'s'}, expected:'2024-01-15 00:00:00.000', show:toYmdHmsM}));
        it('rejects what a serial shows when it is not ISO', testCell({typeName:'timestamp', cell:{v:45306.4375, w:'15/01/2024 10:30', t:'n'}, expectedError:/invalid datetime/}));
        it('rejects an ISO text with T and milliseconds', testCell({typeName:'timestamp', cell:{v:'2024-01-15T10:30:00.123', w:'2024-01-15T10:30:00.123', t:'s'}, expectedError:/invalid datetime/}));
    });
    describe("time", function(){
        it('takes hours and minutes', testCell({typeName:'time', cell:{v:'10:30', w:'10:30', t:'s'}, expected:'10:30'}));
        it('takes hours, minutes and seconds', testCell({typeName:'time', cell:{v:'9:05:07', w:'9:05:07', t:'s'}, expected:'9:05:07'}));
        it('takes what a serial shows', testCell({typeName:'time', cell:{v:0.4375, w:'10:30:00', t:'n'}, expected:'10:30'}));
        it('rejects milliseconds', testCell({typeName:'time', cell:{v:'10:30:00.123', w:'10:30:00.123', t:'s'}, expectedError:/NOT time/}));
    });
    describe("jsonb", function(){
        it('takes a JSON text', testCell({typeName:'jsonb', cell:{v:'{"a":1}', w:'{"a":1}', t:'s'}, expected:{a:1}}));
        it('rejects a text that is not JSON', testCell({typeName:'jsonb', cell:{v:'{a', w:'{a', t:'s'}, expectedError:SyntaxError}));
    });
});
