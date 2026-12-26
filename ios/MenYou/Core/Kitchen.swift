import Foundation

struct Upload {
    let name, type: String
    let data: Data
}

struct Refused: LocalizedError {
    let reason: String
    static let words = [
        "unknown_group": "That code doesn't match a group", "group_full": "That group is full", "unknown_chef": "That chef key doesn't match anyone",
        "unknown_dish": "That dish is gone", "three_a_day": "3 dishes a day max · the day ends at 4 am", "cooking_only": "Your group is home cooking only for now",
        "too_short": "Type a little more", "unknown_review": "That review is gone", "your_turn_is_over": "Wait for someone to answer you first", "bad_file": "That didn't save right. Try again",
        "bad_words": "Let's keep it kind. Try other words", "unknown_thing": "That's already gone", "bad_story": "That story didn't save right. Say it again", "bad_setting": "Something on the table didn't save right. Take it off and add it again", "bad_levels": "That didn't record right. Try again", "unknown_ask": "That doesn't work yet. Text Kori instead",
        "bad_username": "Usernames are 3 to 20 letters, numbers or _", "username_taken": "Somebody has that username. Try another", "unknown_person": "Couldn't find that person", "not_friends": "You have to be friends first",
        "unknown_code": "That code doesn't work anymore. Ask for a new one", "own_code": "That's your own code", "empty_group": "Pick at least one friend", "too_many_groups": "20 groups is the most. Leave one first", "gone_group": "That group's gone",
        "slow_down": "That's a lot at once. Try again later", "busy_kitchen": "Lots of people are joining right now. Try again in an hour", "must_agree": "Tick both boxes first", "bad_id": "That didn't save right. Try again", "bad_time": "The rest didn't load. Try again",
        "own_line": "That's your own. Let a friend eat it", "bad_sound": "That sound didn't save right. Try again", "first_three": "Record ba, ki and mo first", "bad_squeak": "That didn't save. Move the slider again"
    ]
    var errorDescription: String? { Self.words[reason] }
}

struct Unreachable: LocalizedError {
    var errorDescription: String? { "No connection. Try again" }
}

struct KitchenDown: LocalizedError {
    var errorDescription: String? { "The kitchen's down. Try again in a minute" }
}

protocol Kitchen {
    func ask(_ what: String, _ body: [String: Any], files: [Upload], key: String?) async throws -> Data
    func file(_ link: String) async throws -> Data
}

extension Kitchen {
    @discardableResult
    func ask(_ what: String, _ body: [String: Any] = [:], files: [Upload] = []) async throws -> Data {
        try await ask(what, body, files: files, key: ChefKey.saved)
    }
}

struct LiveKitchen: Kitchen {
    private static let door = URL(string: "https://shztjiprabaprzioqhrt.supabase.co/functions/v1/api")!

    func ask(_ what: String, _ body: [String: Any], files: [Upload], key: String?) async throws -> Data {
        if ChefKey.isMadeUp { throw Unreachable() }
        var question = body
        question["do"] = what
        question["key"] = key
        var form = Form()
        form.add("ask", try JSONSerialization.data(withJSONObject: question))
        for file in files { form.add(file.name, file.data, type: file.type) }
        var request = URLRequest(url: Self.door, timeoutInterval: 40)
        request.httpMethod = "POST"
        request.setValue("multipart/form-data; boundary=\(form.boundary)", forHTTPHeaderField: "Content-Type")
        guard let (data, response) = try? await URLSession.shared.upload(for: request, from: form.finished) else { throw Unreachable() }
        if (response as? HTTPURLResponse)?.statusCode == 200 { return data }
        let reason = (try? JSONDecoder().decode([String: String].self, from: data))?["error"] ?? ""
        if Refused.words[reason] != nil { throw Refused(reason: reason) }
        throw KitchenDown()
    }

    func file(_ link: String) async throws -> Data {
        if ChefKey.isMadeUp { throw Unreachable() }
        let (data, response) = try await URLSession.shared.data(from: URL(string: link, relativeTo: Self.door)!)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw Unreachable() }
        return data
    }
}

private struct Form {
    let boundary = "menyou-" + UUID().uuidString
    private var body = Data()

    mutating func add(_ name: String, _ data: Data, type: String? = nil) {
        body += Data("--\(boundary)\r\nContent-Disposition: form-data; name=\"\(name)\"".utf8)
        if let type { body += Data("; filename=\"\(name)\"\r\nContent-Type: \(type)".utf8) }
        body += Data("\r\n\r\n".utf8) + data + Data("\r\n".utf8)
    }

    var finished: Data { body + Data("--\(boundary)--\r\n".utf8) }
}
